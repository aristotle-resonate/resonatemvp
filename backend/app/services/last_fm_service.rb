class LastFmService
  BASE_URL = "http://ws.audioscrobbler.com/2.0/"

  def initialize
    @api_key = ENV["LASTFM_API_KEY"]
    @connection = Faraday.new(BASE_URL) do |f|
      f.response :json
      f.adapter Faraday.default_adapter
    end
  end

  # Validate that a Last.fm username exists and return basic info
  def validate_user(username)
    response = get("user.getInfo", user: username)
    return nil unless response&.dig("user")
    {
      username: response.dig("user", "name"),
      real_name: response.dig("user", "realname"),
      image_url: response.dig("user", "image")&.last&.fetch("#text", nil),
      playcount: response.dig("user", "playcount")&.to_i
    }
  rescue
    nil
  end

  # user.getTopArtists — period: overall, 7day, 1month, 3month, 6month, 12month
  def get_top_artists(username, period: "3month", limit: 50)
    response = get("user.getTopArtists", user: username, period: period, limit: limit)
    artists = response&.dig("topartists", "artist") || []
    artists = [artists] unless artists.is_a?(Array)

    artists.map do |a|
      {
        name: a["name"],
        playcount: a["playcount"]&.to_i,
        mbid: a["mbid"].presence,
        image_url: extract_image(a["image"])
      }
    end
  rescue => e
    Rails.logger.error("LastFmService#get_top_artists error: #{e.message}")
    []
  end

  # user.getTopTracks
  def get_top_tracks(username, period: "3month", limit: 50)
    response = get("user.getTopTracks", user: username, period: period, limit: limit)
    tracks = response&.dig("toptracks", "track") || []
    tracks = [tracks] unless tracks.is_a?(Array)

    tracks.map do |t|
      {
        name: t["name"],
        artist: t.dig("artist", "name"),
        playcount: t["playcount"]&.to_i,
        mbid: t["mbid"].presence,
        image_url: extract_image(t["image"])
      }
    end
  rescue => e
    Rails.logger.error("LastFmService#get_top_tracks error: #{e.message}")
    []
  end

  # user.getRecentTracks
  def get_recent_tracks(username, limit: 50)
    response = get("user.getRecentTracks", user: username, limit: limit)
    tracks = response&.dig("recenttracks", "track") || []
    tracks = [tracks] unless tracks.is_a?(Array)

    tracks.filter_map do |t|
      next if t.dig("@attr", "nowplaying") == "true"
      {
        name: t["name"],
        artist: t.dig("artist", "#text"),
        image_url: extract_image(t["image"]),
        played_at: t.dig("date", "uts")&.to_i
      }
    end
  rescue => e
    Rails.logger.error("LastFmService#get_recent_tracks error: #{e.message}")
    []
  end

  # user.getTopTags
  def get_top_tags(username, limit: 10)
    response = get("user.getTopTags", user: username, limit: limit)
    tags = response&.dig("toptags", "tag") || []
    tags = [tags] unless tags.is_a?(Array)
    tags.map { |t| t["name"] }
  rescue => e
    Rails.logger.error("LastFmService#get_top_tags error: #{e.message}")
    []
  end

  private

  def get(method, params = {})
    response = @connection.get("", params.merge(
      method: method,
      api_key: @api_key,
      format: "json"
    ))
    return nil unless response.success?
    response.body
  rescue => e
    Rails.logger.error("LastFmService HTTP error: #{e.message}")
    nil
  end

  def extract_image(image_array)
    return nil unless image_array.is_a?(Array)
    # Last.fm returns images in sizes: small, medium, large, extralarge, mega
    large = image_array.find { |i| i["size"] == "extralarge" } ||
            image_array.find { |i| i["size"] == "large" } ||
            image_array.last
    large&.fetch("#text", nil).presence
  end
end
