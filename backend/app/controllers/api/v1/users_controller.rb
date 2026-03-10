class Api::V1::UsersController < ApplicationController
  before_action :authenticate_user!, except: [:create, :search_catalog]
  
  def index
    if params[:query].present?
      # Search users by display name
      users = User.where("display_name ILIKE ?", "%#{params[:query]}%")
        .where.not(id: Current.user.id)
        .limit(20)
    else
      # Return all users except current user
      users = User.where.not(id: Current.user.id).limit(20)
    end
    
    render json: users.map { |user| user_with_compatibility(user) }
  end

  def create
    user = User.create(user_params)
    render json: user
  end
  
  # GET /api/v1/users/:id
  # Returns detailed profile data for a specific user
  def show
    # Find the user whose profile is being requested
    target_user = User.includes(:anthem_track).find_by(id: params[:id])

    if target_user
      # Pass the target user and the current user (requester) to the helper
      profile_data = user_profile_data(target_user, Current.user)
      render json: profile_data
    else
      render json: { error: "User not found" }, status: :not_found
    end
  end

  def current_with_role
    user = Current.user
    Rails.logger.info("UsersController#current_with_role called for user #{user.id} with role #{user.role}")
    
    # Return a consistent response format
    render json: {
      id: user.id,
      display_name: user.display_name,
      role: user.role,
      email_address: user.email_address,
      profile_photo_url: user.profile_photo_url
    }
  rescue => e
    Rails.logger.error("Error in current_with_role: #{e.message}")
    render json: { error: "Error retrieving user role" }, status: :internal_server_error
  end

  def show_profile
    user = User.find_by(id: params[:id])
    return render json: { error: "User not found" }, status: :not_found unless user

    # Eager load anthem track for the user being viewed
    user = User.includes(:anthem_track).find(params[:id]) # Re-find with includes

    profile_data = {}

    # --- Base Profile Data ---
    if user.id != Current.user.id
      # Calculate compatibility if viewing another user
      # Ensure this helper doesn't overwrite spotify data we add later
      profile_data = user_with_compatibility_and_anthem(user)
    else
      # Basic data if viewing own profile
      profile_data = {
        id: user.id,
        display_name: user.display_name,
        profile_photo_url: user.profile_photo_url,
        anthem_track: format_track(user.anthem_track) # Assuming format_track helper exists
      }
    end

    # --- Augment with Spotify Data (for viewed user) ---
    profile_data[:spotify_connected] = user.spotify_access_token.present?
    # Initialize Spotify data keys with defaults
    profile_data[:top_tracks] = []
    profile_data[:top_artists] = []
    profile_data[:favorite_genres] = []
    profile_data[:mutual_artists] = [] # Initialize mutual artists array

    if profile_data[:spotify_connected]
      begin
        # Fetch viewed user's Spotify data using cache
        user_top_tracks = Rails.cache.fetch("user:#{user.id}:top_tracks:short_term", expires_in: 1.hour) do
          user.get_top_tracks(limit: 10)
        end
        # Fetch more artists for the viewed user to improve potential for mutuals later
        user_top_artists = Rails.cache.fetch("user:#{user.id}:top_artists:medium_term", expires_in: 1.hour) do
          user.get_top_artists(limit: 50, time_range: 'medium_term') # Fetch 50 medium term
        end
        genre_data = Rails.cache.fetch("user:#{user.id}:genre_breakdown", expires_in: 1.hour) do
          user.genre_breakdown
        end

        # Assign fetched data, ensuring arrays even if cache returns nil
        profile_data[:top_tracks] = user_top_tracks&.take(10) || [] # Only show top 10 tracks
        profile_data[:top_artists] = user_top_artists&.take(10) || [] # Only show top 10 artists initially
        profile_data[:favorite_genres] = genre_data&.keys&.take(5) || []

        # --- Calculate Mutual Artists (only if viewing another profile & current user connected) ---
        if user.id != Current.user.id && Current.user.spotify_access_token.present? && user_top_artists.present?
          begin
            # Fetch current user's top artists using cache (also fetch more)
            current_user_top_artists = Rails.cache.fetch("user:#{Current.user.id}:top_artists:medium_term", expires_in: 1.hour) do
              Current.user.get_top_artists(limit: 50, time_range: 'medium_term')
            end

            if current_user_top_artists.present?
              # Extract unique artist IDs (assuming objects/hashes have an `id` or `spotify_id`)
              # Adjust `.id` if the actual attribute name is different (e.g., `.spotify_id`)
              user_artist_ids = user_top_artists.map { |a| a.try(:id) || a[:id] }.compact.uniq
              current_user_artist_ids = current_user_top_artists.map { |a| a.try(:id) || a[:id] }.compact.uniq

              mutual_artist_ids = user_artist_ids & current_user_artist_ids

              # Get the details of the mutual artists from the viewed user's fetched list
              mutual_artists_data = user_top_artists.select { |a| mutual_artist_ids.include?(a.try(:id) || a[:id]) }

              # Limit to 3
              profile_data[:mutual_artists] = mutual_artists_data.take(3)
            end
          rescue => e
            Rails.logger.error("Error fetching/calculating mutual artists for user #{user.id} vs current_user #{Current.user.id}: #{e.message}")
            # Keep profile_data[:mutual_artists] as []
          end
        end
        # --- End Mutual Artists Calculation ---

        # Log counts after all calculations
        Rails.logger.info("User #{user.id} show_profile - Tracks: #{profile_data[:top_tracks].size}, Artists: #{profile_data[:top_artists].size}, Genres: #{profile_data[:favorite_genres].size}, Mutual: #{profile_data[:mutual_artists].size}")

      rescue => e
        Rails.logger.error("Error fetching Spotify data for user #{user.id} in show_profile: #{e.message}")
        profile_data[:spotify_error] = "Could not fetch music data"
        # Ensure arrays are empty on error; mutual_artists already defaulted to []
        profile_data[:top_tracks] = []
        profile_data[:top_artists] = []
        profile_data[:favorite_genres] = []
        profile_data[:mutual_artists] = [] # Explicitly reset here too for safety
      end
    end

    render json: profile_data
  end

  def user_top_tracks
    user = Current.user
    top_tracks = user.get_top_tracks
    render json: top_tracks
  end

  def user_top_artists
    user = Current.user
    top_artists = user.get_top_artists
    render json: top_artists
  end
  
  def compatibility
    user = Current.user
    compatibility = Current.user.musical_compatibility_with(user, depth: params[:depth]&.to_sym || :medium)
    
    render json: {
      compatibility: compatibility,
      user_id: user.id,
      display_name: user.display_name
    }
  end
  
  def discover_users
    # Find users with similar music taste
    all_users = User.where.not(id: Current.user.id).limit(50)
    
    users_with_compatibility = all_users.map do |user|
      {
        id: user.id,
        display_name: user.display_name,
        profile_photo_url: user.profile_photo_url,
        compatibility: Current.user.musical_compatibility_with(user)
      }
    end
    
    # Sort by compatibility score
    sorted_users = users_with_compatibility.sort_by { |u| -u[:compatibility] }
    
    render json: sorted_users
  end
  
  def music_recommendations
    # Get music recommendations based on friends' listening habits
    recommendations_hash = Current.user.friend_based_recommendations(limit: params[:limit]&.to_i || 20)
    
    # Access the 'tracks' array from the hash
    recommendation_tracks = recommendations_hash['tracks'] || []
    
    # Format the response
    formatted_recommendations = recommendation_tracks.map do |track|
      # Handle different track formats
      if track.is_a?(Hash) && track[:id].present?
        # Handle format from our fallback mechanism (symbol keys)
        {
          id: track[:id],
          name: track[:name],
          artist: track[:artist],
          album: track[:album] || "Unknown Album",
          album_art_url: track[:album_art_url] || track[:image_url] || "https://via.placeholder.com/300",
          popularity: track[:popularity] || 0,
          preview_url: track[:preview_url],
          uri: track[:uri] || "spotify:track:#{track[:id]}"
        }
      elsif track.is_a?(Hash) && track['id'].present?
        # Handle format from Spotify API (string keys)
        artist_name = if track['artists'] && track['artists'].first
                        track['artists'].first['name']
                      else
                        "Unknown Artist"
                      end
                      
        album_name = track['album'] ? track['album']['name'] : "Unknown Album"
        
        album_art = if track['album'] && track['album']['images'] && track['album']['images'].first
                      track['album']['images'].first['url']
                    else
                      "https://via.placeholder.com/300"
                    end
        
        {
          id: track['id'],
          name: track['name'],
          artist: artist_name,
          album: album_name,
          album_art_url: album_art,
          popularity: track['popularity'] || 0,
          preview_url: track['preview_url'],
          uri: track['uri'] || "spotify:track:#{track['id']}"
        }
      else
        # Skip invalid tracks
        nil
      end
    end.compact # Remove any nil entries
    
    render json: formatted_recommendations
  end

  # POST /api/v1/users/connect_lastfm
  # Validate a Last.fm username, save it, and kick off the data import job
  def connect_lastfm
    username = params[:username]&.strip
    return render json: { error: "Username required" }, status: :bad_request if username.blank?

    service = LastFmService.new
    lastfm_user = service.validate_user(username)
    return render json: { error: "Last.fm user not found" }, status: :not_found unless lastfm_user

    Current.user.update!(
      lastfm_username: lastfm_user[:username],
      lastfm_connected_at: Time.current,
      music_data_source: "lastfm"
    )

    FetchLastFmDataJob.perform_async(Current.user.id)

    render json: {
      message: "Last.fm connected",
      lastfm_username: lastfm_user[:username],
      preview: lastfm_user
    }
  rescue => e
    Rails.logger.error("connect_lastfm error: #{e.message}")
    render json: { error: "Failed to connect Last.fm" }, status: :internal_server_error
  end

  # POST /api/v1/users/:id/music_taste
  # Manual taste submission: accepts arrays of artist names and track names
  def save_music_taste
    artist_names = Array(params[:artists]).compact_blank
    track_tuples = Array(params[:tracks]).compact_blank  # [{ name:, artist: }, ...]

    artist_names.each do |name|
      artist = Artist.find_or_create_by(name: name)
      UserArtist.find_or_create_by(user_id: Current.user.id, artist_id: artist.id)
      ArtistDataJob.perform_async(artist.id) if artist.saved_changes?
    end

    track_tuples.each do |t|
      next if t[:name].blank? || t[:artist].blank?
      track = Track.find_or_create_by(song_name: t[:name], artist: t[:artist])
      UserTrack.find_or_create_by(user_id: Current.user.id, track_id: track.id)
      TrackDataJob.perform_async(track.id) if track.saved_changes?
    end

    Current.user.update!(music_data_source: "manual") if Current.user.music_data_source == "manual"
    UserEmbeddingJob.perform_async(Current.user.id)

    render json: { message: "Music taste saved" }
  rescue => e
    Rails.logger.error("save_music_taste error: #{e.message}")
    render json: { error: "Failed to save music taste" }, status: :internal_server_error
  end

  # GET /api/v1/search?q=&type=artist|track
  # Proxy to Spotify catalog search using Client Credentials (no user scope — unrestricted)
  def search_catalog
    query = params[:q]
    type  = %w[artist track].include?(params[:type]) ? params[:type] : "artist"
    return render json: { error: "Query required" }, status: :bad_request if query.blank?

    token = spotify_client_token
    return render json: { error: "Spotify unavailable" }, status: :service_unavailable unless token

    conn = Faraday.new("https://api.spotify.com") do |f|
      f.response :json
    end

    response = conn.get("/v1/search") do |req|
      req.headers["Authorization"] = "Bearer #{token}"
      req.params = { q: query, type: type, limit: 20 }
    end

    render json: response.body
  rescue => e
    Rails.logger.error("search_catalog error: #{e.message}")
    render json: { error: "Search failed" }, status: :internal_server_error
  end

  private

  def user_params
    params.require(:user).permit(:email, :password)
  end

  def spotify_client_token
    Rails.cache.fetch("spotify:client_token", expires_in: 55.minutes) do
      conn = Faraday.new("https://accounts.spotify.com") do |f|
        f.request :url_encoded
        f.response :json
      end
      response = conn.post("/api/token") do |req|
        req.headers["Authorization"] = "Basic #{Base64.strict_encode64("#{ENV['SPOTIFY_CLIENT_ID']}:#{ENV['SPOTIFY_CLIENT_SECRET']}")}"
        req.body = { grant_type: "client_credentials" }
      end
      response.body["access_token"]
    end
  end
  
  def user_with_compatibility(user)
    {
      id: user.id,
      display_name: user.display_name,
      profile_photo_url: user.profile_photo_url,
      compatibility: Current.user.musical_compatibility_with(user)
    }
  end
  
  def user_with_compatibility_and_anthem(user)
    {
      id: user.id,
      display_name: user.display_name,
      profile_photo_url: user.profile_photo_url,
      compatibility: Current.user.musical_compatibility_with(user),
      anthem_track: format_track(user.anthem_track)
    }
  end
  
  def format_track(track)
    return nil unless track
    {
      id: track.id,
      name: track.song_name,
      artist: track.artist,
      album_art_url: track.image_url,
      spotify_id: track.spotify_id,
      preview_url: track.preview_url
      # Add other relevant track details if needed
    }
  end
  
  def user_profile_data(user, requester = nil)
    data = {
      id: user.id,
      display_name: user.display_name,
      profile_photo_url: user.profile_photo_url,
      spotify_connected: user.spotify_access_token.present?,
      anthem_track: format_track(user.anthem_track) # Add formatted anthem track
    }

    # Only include sensitive or extended data if requester is the user themselves or a friend
    can_view_details = requester.nil? || requester == user || requester.is_friend_with?(user)

    if can_view_details && user.spotify_access_token.present?
      begin
        # Fetch data only if allowed and connected
        # Use cached data if available, otherwise fetch fresh
        # Note: Consider moving API calls to background jobs or services for better performance
        data[:top_artists] = Rails.cache.fetch("user:#{user.id}:top_artists:short_term", expires_in: 1.hour) do
          user.get_top_artists(limit: 9)
        end
        data[:top_tracks] = Rails.cache.fetch("user:#{user.id}:top_tracks:short_term", expires_in: 1.hour) do
          user.get_top_tracks(limit: 5)
        end
        
        # Add favorite genres (top 5)
        genre_data = Rails.cache.fetch("user:#{user.id}:genre_breakdown", expires_in: 1.hour) do
          user.genre_breakdown
        end
        data[:favorite_genres] = genre_data.keys.take(5) # Get top 5 genre names
        
        # Add compatibility score if viewing another user's profile
        if requester && requester != user
          data[:compatibility] = requester.musical_compatibility_with(user)
        end
        
      rescue => e
        Rails.logger.error "Error fetching Spotify data for user #{user.id} in profile: #{e.message}"
        # Return basic data even if Spotify fetch fails
        data[:top_artists] = [] # Default to empty array on error
        data[:top_tracks] = []  # Default to empty array on error
        data[:favorite_genres] = [] # Default to empty array on error
      end
    else
      # Set defaults if user cannot view details or not connected
      data[:top_artists] = []
      data[:top_tracks] = []
      data[:favorite_genres] = []
    end

    data
  end
end
