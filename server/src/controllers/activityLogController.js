import ActivityLog from "../models/ActivityLog.js";

// Get all logs — for admin
export const getAllLogs = async (req, res) => {
  try {
    const { page = 1, limit = 10, sortBy = "createdAt", sortOrder = "desc" } = req.query;
    const logs = await ActivityLog.find()
      .populate("performedBy", "email role")
      .populate("targetResource", "title")
      .sort({ [sortBy]: sortOrder === "desc" ? -1 : 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await ActivityLog.countDocuments();
    res.status(200).json({ logs, totalPages: Math.ceil(total / limit) });
  } catch (error) {
    console.error("Error fetching all logs:", error);
    res.status(500).json({ message: "Error fetching logs", error: error.message });
  }
};

// Get my logs — for current user
export const getMyLogs = async (req, res) => {
  try {
    const { page = 1, limit = 10, sortBy = "createdAt", sortOrder = "desc" } = req.query;
    const userId = req.user._id;
    const logs = await ActivityLog.find({ performedBy: userId })
      .populate("performedBy", "name email")
      .populate("targetResource", "title")
      .sort({ [sortBy]: sortOrder === "desc" ? -1 : 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await ActivityLog.countDocuments({ performedBy: userId });
    res.status(200).json({ logs, totalPages: Math.ceil(total / limit) });
  } catch (error) {
    console.error("Error fetching user logs:", error);
    res.status(500).json({ message: "Error fetching your logs", error: error.message });
  }
};