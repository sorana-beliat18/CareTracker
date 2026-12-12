import Notification from "../models/Notification.js";

export async function createNotification(userId, message) {
  try {
    await Notification.create({ userId, message });
  } catch (error) {
    console.error("Failed to create notification:", error);
  }
}