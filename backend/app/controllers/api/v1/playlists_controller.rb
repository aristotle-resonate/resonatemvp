class Api::V1::PlaylistsController < ApplicationController
  before_action :authenticate_user!

  # GET /api/v1/playlists
  def index
    playlists = SharedPlaylist.for_user(Current.user)
                              .includes(:user, :friend)
                              .order(created_at: :desc)
    render json: playlists.map { |p| playlist_json(p) }
  end

  # GET /api/v1/playlists/:id
  def show
    playlist = SharedPlaylist.for_user(Current.user).find_by(id: params[:id])
    return render json: { error: "Not found" }, status: :not_found unless playlist
    render json: playlist_json(playlist)
  end

  # POST /api/v1/playlists/shared/:user_id
  # Create a shared playlist with another user
  def create_shared
    other_user = User.find(params[:user_id])

    unless Current.user.is_friend_with?(other_user)
      return render json: { error: "You must be friends with this user to create a shared playlist" }, status: :forbidden
    end

    spotify_playlist = Current.user.create_shared_playlist_with(other_user)
    return render json: { error: "Failed to create shared playlist" }, status: :unprocessable_entity unless spotify_playlist

    record = SharedPlaylist.create!(
      user: Current.user,
      friend: other_user,
      spotify_playlist_id: spotify_playlist[:id] || spotify_playlist["id"],
      name: spotify_playlist[:name] || spotify_playlist["name"],
      spotify_url: spotify_playlist.dig(:external_urls, :spotify) ||
                   spotify_playlist.dig("external_urls", "spotify"),
      track_count: spotify_playlist[:tracks]&.[](:total) ||
                   spotify_playlist.dig("tracks", "total") || 0
    )

    render json: { playlist: playlist_json(record).merge(spotify: spotify_playlist) }, status: :created
  end

  private

  def playlist_json(playlist)
    {
      id: playlist.id,
      name: playlist.name,
      spotify_playlist_id: playlist.spotify_playlist_id,
      spotify_url: playlist.spotify_url,
      track_count: playlist.track_count,
      created_at: playlist.created_at,
      user: { id: playlist.user.id, display_name: playlist.user.display_name, profile_photo_url: playlist.user.profile_photo_url },
      friend: { id: playlist.friend.id, display_name: playlist.friend.display_name, profile_photo_url: playlist.friend.profile_photo_url }
    }
  end
end
