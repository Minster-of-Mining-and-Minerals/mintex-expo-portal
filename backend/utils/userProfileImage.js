const { v4: uuidv4 } = require("uuid");

/**
 * Attach profile image from an uploaded attachment and keep user_attachments in sync.
 */
async function syncUserProfileImage(
  user,
  attachmentId,
  { UserAttachment, Attachment },
  transaction
) {
  if (attachmentId === undefined) return;

  if (!attachmentId) {
    await UserAttachment.destroy({
      where: { user_id: user.user_id, purpose: "profile" },
      transaction,
    });
    await user.update({ profile_image_attachment_id: null }, { transaction });
    return;
  }

  const att = await Attachment.findByPk(attachmentId, { transaction });
  if (!att) {
    const err = new Error("Profile image attachment not found");
    err.code = "ATTACHMENT_NOT_FOUND";
    throw err;
  }

  await UserAttachment.destroy({
    where: { user_id: user.user_id, purpose: "profile" },
    transaction,
  });

  await UserAttachment.create(
    {
      user_attachment_id: uuidv4(),
      user_id: user.user_id,
      attachment_id: attachmentId,
      purpose: "profile",
    },
    { transaction }
  );

  await user.update({ profile_image_attachment_id: attachmentId }, { transaction });
}

function formatUserWithProfileImage(user) {
  const plain = user.get ? user.get({ plain: true }) : { ...user };
  const profileImage = plain.profileImage;
  plain.profile_image_attachment_id =
    plain.profile_image_attachment_id || null;
  plain.profile_image = profileImage?.file_path
    ? String(profileImage.file_path).replace(/\\/g, "/")
    : null;
  if (plain.profileImage) {
    plain.profileImage = {
      attachment_id: plain.profileImage.attachment_id,
      file_name: plain.profileImage.file_name,
      file_path: plain.profile_image,
    };
  }
  return plain;
}

function getProfileImageInclude(Attachment) {
  return {
    model: Attachment,
    as: "profileImage",
    required: false,
    attributes: ["attachment_id", "file_name", "file_path"],
  };
}

module.exports = {
  syncUserProfileImage,
  formatUserWithProfileImage,
  getProfileImageInclude,
};
