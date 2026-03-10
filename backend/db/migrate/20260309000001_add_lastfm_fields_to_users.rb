class AddLastfmFieldsToUsers < ActiveRecord::Migration[8.0]
  def change
    add_column :users, :lastfm_username, :string
    add_column :users, :lastfm_connected_at, :datetime
    add_column :users, :music_data_source, :string, default: "manual"
    add_index :users, :lastfm_username, unique: true, where: "lastfm_username IS NOT NULL"
  end
end
