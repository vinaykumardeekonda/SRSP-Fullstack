// src/controllers/adminController.js
import mongoose from "mongoose";
import Resource from "../models/Resource.js";
import User from "../models/userModel.js";
import ActivityLog from "../models/ActivityLog.js";
import sendEmail from "../utils/sendEmails.js"; // make sure this filename matches exactly

// tiny helper – accept id from params, body, or query
const getId = (req) => req.params?.id || req.body?.id || req.query?.id;

const isValidId = (id) => mongoose.isValidObjectId(id);

// ----------------- Approve / Reject -----------------
export const approveResource = async (req, res) => {
  try {
    const id = getId(req);
    if (!id) return res.status(400).json({ message: "Resource ID is required" });
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid Resource ID" });

    const resource = await Resource.findById(id).populate("uploadedBy", "name email");
    if (!resource) return res.status(404).json({ message: "Resource not found" });

    resource.status = "approved";
    await resource.save();

    // optional email
    if (resource.uploadedBy?.email) {
      await sendEmail(
        resource.uploadedBy.email,
        "Your Resource has been Approved!",
        `Hello ${resource.uploadedBy.name || "there"},\n\nYour resource "${resource.title}" has been approved.\n\n- Student Portal Team`
      );
    }

    res.json({ message: "✅ Resource approved", resource });
  } catch (err) {
    console.error("❌ approveResource error:", err);
    res.status(500).json({ message: "Failed to approve resource" });
  }
};

export const rejectResource = async (req, res) => {
  try {
    const id = getId(req);
    const { reason = "" } = req.body || {};
    if (!id) return res.status(400).json({ message: "Resource ID is required" });
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid Resource ID" });

    const resource = await Resource.findById(id).populate("uploadedBy", "name email");
    if (!resource) return res.status(404).json({ message: "Resource not found" });

    resource.status = "rejected";
    await resource.save();

    if (resource.uploadedBy?.email) {
      await sendEmail(
        resource.uploadedBy.email,
        "Your Resource was Rejected",
        `Hello ${resource.uploadedBy.name || "there"},\n\nYour resource "${resource.title}" was rejected.${reason ? `\nReason: ${reason}` : ""}\n\n- Student Portal Team`
      );
    }

    res.json({ message: "✅ Resource rejected", resource });
  } catch (err) {
    console.error("❌ rejectResource error:", err);
    res.status(500).json({ message: "Failed to reject resource" });
  }
};

// ----------------- Generic Status Update -----------------
export const updateResourceStatus = async (req, res) => {
  try {
    const id = getId(req);
    const { status } = req.body || {};

    if (!id) return res.status(400).json({ message: "Resource ID is required" });
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid Resource ID" });
    if (!["approved", "rejected", "pending"].includes(status)) {
      return res.status(400).json({ message: "Invalid status. Use approved|rejected|pending" });
    }

    const resource = await Resource.findById(id).populate("uploadedBy", "name email");
    if (!resource) return res.status(404).json({ message: "Resource not found" });

    resource.status = status;
    await resource.save();

    if (resource.uploadedBy?.email) {
      await sendEmail(
        resource.uploadedBy.email,
        `Your Resource is ${status}`,
        `Hello ${resource.uploadedBy.name || "there"},\n\nYour resource "${resource.title}" is now "${status}".\n\n- Student Portal Team`
      );
    }

    res.json({ message: "✅ Status updated", resource });
  } catch (err) {
    console.error("❌ updateResourceStatus error:", err);
    res.status(500).json({ message: "Server error updating status" });
  }
};

// ----------------- Delete -----------------
export const deleteResource = async (req, res) => {
  try {
    const id = getId(req);
    if (!id) return res.status(400).json({ message: "Resource ID is required" });
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid Resource ID" });

    const resource = await Resource.findById(id).populate("uploadedBy", "name email");
    if (!resource) return res.status(404).json({ message: "Resource not found" });

    if (resource.uploadedBy?.email) {
      await sendEmail(
        resource.uploadedBy.email,
        "Resource Deleted",
        `Hello ${resource.uploadedBy.name || "there"},\n\nYour resource "${resource.title}" has been deleted by the admin.\n\n- Student Portal Team`
      );
    }

    await resource.deleteOne();
    res.json({ message: "✅ Resource deleted" });
  } catch (err) {
    console.error("❌ deleteResource error:", err);
    res.status(500).json({ message: "Server error deleting resource" });
  }
};

// ----------------- Lists / Logs -----------------
export const getAllResourcesForAdmin = async (_req, res) => {
  try {
    const resources = await Resource.find()
      .populate("uploadedBy", "id email alias")
      .sort({ createdAt: -1 });
    res.json(resources);
  } catch (err) {
    console.error("❌ getAllResourcesForAdmin error:", err);
    res.status(500).json({ message: "Failed to fetch resources" });
  }
};

export const getPendingResources = async (_req, res) => {
  try {
    const resources = await Resource.find({ status: "pending" })
      .populate("uploadedBy", "id name email")
      .sort({ createdAt: -1 });
    res.json(resources);
  } catch (err) {
    console.error("❌ getPendingResources error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const getLogs = async (_req, res) => {
  try {
    const logs = await ActivityLog.find()
      .populate("performedBy", "alias email")
      .populate("targetResource", "title")
      .sort({ createdAt: -1 })
      .limit(100);

    const formatted = logs.map((log) => ({
      id: log._id,
      timestamp: log.createdAt,
      action: log.action,
      user: log.performedBy?.alias || "Unknown",
      realUser: log.performedBy ? `${log.performedBy.alias} (${log.performedBy.email})` : "Unknown user",
      details: log.details || "",
      ipAddress: log.ipAddress || "",
      resource: log.targetResource?.title || "",
    }));

    res.json({ logs: formatted });
  } catch (err) {
    console.error("❌ getLogs error:", err);
    res.status(500).json({ message: "Failed to fetch logs" });
  }
};

