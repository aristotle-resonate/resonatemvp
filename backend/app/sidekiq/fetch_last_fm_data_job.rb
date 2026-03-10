class FetchLastFmDataJob
  include Sidekiq::Job

  def perform(user_id)
    user = User.find_by(id: user_id)
    unless user&.lastfm_username.present?
      Rails.logger.warn("FetchLastFmDataJob: User #{user_id} not found or missing Last.fm username.")
      return
    end

    Rails.logger.info("FetchLastFmDataJob: Fetching Last.fm data for user #{user.id} (@#{user.lastfm_username})")

    service = LastFmService.new

    import_artists(user, service)
    import_tracks(user, service)

    UserEmbeddingJob.perform_async(user.id)

    Rails.logger.info("FetchLastFmDataJob: Completed for user #{user.id}")
  rescue => e
    Rails.logger.error("FetchLastFmDataJob failed for user #{user_id}: #{e.message}")
    Rails.logger.error(e.backtrace.join("\n"))
  end

  private

  def import_artists(user, service)
    top_artists = service.get_top_artists(user.lastfm_username, period: "3month", limit: 50)
    return if top_artists.empty?

    top_artists.each do |artist_data|
      next if artist_data[:name].blank?

      artist = Artist.find_or_create_by(name: artist_data[:name]) do |a|
        a.image_url = artist_data[:image_url]
      end

      UserArtist.find_or_create_by(user_id: user.id, artist_id: artist.id)

      ArtistDataJob.perform_async(artist.id) if artist.saved_changes?
    end
  rescue => e
    Rails.logger.error("FetchLastFmDataJob#import_artists error: #{e.message}")
  end

  def import_tracks(user, service)
    top_tracks = service.get_top_tracks(user.lastfm_username, period: "3month", limit: 50)
    return if top_tracks.empty?

    top_tracks.each do |track_data|
      next if track_data[:name].blank? || track_data[:artist].blank?

      track = Track.find_or_create_by(
        song_name: track_data[:name],
        artist: track_data[:artist]
      ) do |t|
        t.image_url = track_data[:image_url]
      end

      UserTrack.find_or_create_by(user_id: user.id, track_id: track.id)

      TrackDataJob.perform_async(track.id) if track.saved_changes?
    end
  rescue => e
    Rails.logger.error("FetchLastFmDataJob#import_tracks error: #{e.message}")
  end
end
