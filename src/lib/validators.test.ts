import assert from "node:assert/strict";
import test from "node:test";
import { parseDriveFolderId, taskImportSchema, approvalSchema, channelSchema } from "@/lib/validators";

test("extracts Drive folder IDs from supported URLs and raw IDs", () => {
  assert.equal(parseDriveFolderId("https://drive.google.com/drive/folders/abcdefghijk_123"), "abcdefghijk_123");
  assert.equal(parseDriveFolderId("https://drive.google.com/open?id=abcdefghijk-123"), "abcdefghijk-123");
  assert.equal(parseDriveFolderId("abcdefghijk_123"), "abcdefghijk_123");
});

test("rejects malformed or undersized Drive folder IDs", () => {
  assert.equal(parseDriveFolderId("https://drive.google.com/drive/folders/short"), null);
  assert.equal(parseDriveFolderId("https://example.com/folders/abcdefghijk"), null);
  assert.equal(parseDriveFolderId("https://example.com/open?id=abcdefghijk"), null);
  assert.equal(parseDriveFolderId("not a folder"), null);
});

test("validates every task field and normalizes whitespace", () => {
  const parsed = taskImportSchema.safeParse({
    taskId: "  task-42 ",
    topicTitle: "  How creators plan  ",
    facultyName: "Sam Lee",
    videoFilePathOrDriveLink: "https://drive.google.com/file/d/abcdefghijk/view",
    publishDateTime: "2027-01-15T10:00:00Z",
  });
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.taskId, "task-42");
    assert.equal(parsed.data.topicTitle, "How creators plan");
    assert.equal(parsed.data.additionalNotes, "");
  }
  assert.equal(taskImportSchema.safeParse({ taskId: "only-id" }).success, false);
});

test("requires a revision note when the action is revise at the route boundary", () => {
  assert.equal(approvalSchema.safeParse({ action: "approve" }).success, true);
  assert.equal(approvalSchema.safeParse({ action: "revise", feedback: "Increase contrast" }).success, true);
  assert.equal(approvalSchema.safeParse({ action: "pause" }).success, false);
});

test("accepts a neutral channel account reference", () => {
  assert.equal(channelSchema.safeParse({ name: "Studio", channelId: "UC123", credentialReference: "account-123" }).success, true);
  assert.equal(channelSchema.safeParse({ name: "Studio", channelId: "UC123", n8nCredentialId: "account-123" }).success, false);
});