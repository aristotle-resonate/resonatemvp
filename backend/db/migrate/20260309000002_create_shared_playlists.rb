class CreateSharedPlaylists < ActiveRecord::Migration[8.0]
  def change
    create_table :shared_playlists do |t|
      t.references :user, null: false, foreign_key: true
      t.references :friend, null: false, foreign_key: { to_table: :users }
      t.string :spotify_playlist_id
      t.string :name
      t.string :spotify_url
      t.integer :track_count, default: 0
      t.timestamps
    end
  end
end
