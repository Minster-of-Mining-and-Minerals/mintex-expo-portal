"use strict";

const { v4: uuidv4 } = require("uuid");
const { Attachment, IssueAttachment, IssueEscalationAttachment, IssueResolutionAttachment } = require("../models");

async function assertAttachmentsExist(attachmentIds) {
  if (!attachmentIds?.length) return [];
  const rows = await Attachment.findAll({
    where: { attachment_id: attachmentIds },
    attributes: ["attachment_id"],
  });
  if (rows.length !== attachmentIds.length) {
    const err = new Error("One or more attachments were not found.");
    err.status = 400;
    throw err;
  }
  return rows;
}

async function linkIssueAttachments(issueId, attachmentIds, uploadedBy, transaction) {
  if (!attachmentIds?.length) return;
  await assertAttachmentsExist(attachmentIds);
  await IssueAttachment.bulkCreate(
    attachmentIds.map((attachment_id) => ({
      issue_attachment_id: uuidv4(),
      issue_id: issueId,
      attachment_id,
      uploaded_by: uploadedBy,
      purpose: "issue",
    })),
    { transaction }
  );
}

async function linkEscalationAttachments(escalationId, attachmentIds, uploadedBy, transaction) {
  if (!attachmentIds?.length) return;
  await assertAttachmentsExist(attachmentIds);
  await IssueEscalationAttachment.bulkCreate(
    attachmentIds.map((attachment_id) => ({
      escalation_attachment_id: uuidv4(),
      escalation_id: escalationId,
      attachment_id,
      uploaded_by: uploadedBy,
    })),
    { transaction }
  );
}

async function linkResolutionAttachments(resolutionId, attachmentIds, uploadedBy, transaction) {
  if (!attachmentIds?.length) return;
  await assertAttachmentsExist(attachmentIds);
  await IssueResolutionAttachment.bulkCreate(
    attachmentIds.map((attachment_id) => ({
      resolution_attachment_id: uuidv4(),
      resolution_id: resolutionId,
      attachment_id,
      uploaded_by: uploadedBy,
    })),
    { transaction }
  );
}

module.exports = {
  linkIssueAttachments,
  linkEscalationAttachments,
  linkResolutionAttachments,
};
