class SharedPlaylist < ApplicationRecord
  belongs_to :user
  belongs_to :friend, class_name: "User"

  scope :for_user, ->(user) { where(user: user).or(where(friend: user)) }
end
