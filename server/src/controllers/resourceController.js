// src/controllers/resourceController.js
import Resource from "../models/Resource.js";
import User from "../models/userModel.js";
import ActivityLog from "../models/ActivityLog.js";
import sendEmail from "../utils/sendEmails.js";
import path from "path";
import fs from "fs";

// ✅ Upload a new resource
export const uploadResource = async (req, res) => {
  try {
    const { title, description, subject, category } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: "File is required" });
    }

    const resource = await Resource.create({
      title,
      description,
      subject,
      type: category, // 👈 map category input to type
      file: req.file.path, // save file path
      uploadedBy: req.user._id,
    });

    res.status(201).json({ message: "Resource uploaded successfully!", resource });
  } catch (error) {
    console.error("❌ Upload error:", error);
    res.status(500).json({ message: "Failed to upload resource" });
  }
};

// ✅ Resources uploaded by logged-in user
export const getResourcesByUser = async (req, res) => {
  try {
    const resources = await Resource.find({ uploadedBy: req.user._id });
    res.status(200).json({ resources });
  } catch (error) {
    console.error("Error fetching user resources:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ Reject resource
export const rejectResource = async (req, res) => {
  try {
    const { id } = req.params;
    const resource = await Resource.findById(id).populate("uploadedBy", "email name");

    if (!resource) return res.status(404).json({ message: "Resource not found." });
    if (resource.status === "rejected")
      return res.status(400).json({ message: "Already rejected." });

    resource.status = "rejected";
    await resource.save();

    if (resource.uploadedBy?.email) {
      await sendEmail(
        resource.uploadedBy.email,
        "Resource Rejected ❌",
        `Hello ${resource.uploadedBy.name}, your uploaded resource "${resource.title}" has been rejected.`,
        `<p>Hi ${resource.uploadedBy.name},<br>Your resource <strong>${resource.title}</strong> was <span style="color:red">rejected</span> by admin.</p>`
      );
    }

    res.json({ message: "Resource rejected and email sent." });
  } catch (error) {
    console.error("Reject resource error:", error);
    res.status(500).json({ message: "Server error while rejecting resource." });
  }
};

// ✅ Approve resource
export const approveResource = async (req, res) => {
  try {
    const { id } = req.params;
    const resource = await Resource.findById(id).populate("uploadedBy", "email name");

    if (!resource) return res.status(404).json({ message: "Not found" });
    if (resource.status === "approved")
      return res.status(400).json({ message: "Already approved" });

    resource.status = "approved";
    await resource.save();

    if (resource.uploadedBy?.email) {
      await sendEmail(
        resource.uploadedBy.email,
        "Resource Approved 🎉",
        `Hello ${resource.uploadedBy.name}, your uploaded resource "${resource.title}" has been approved!`,
        `<p>Hi ${resource.uploadedBy.name},<br>Your resource <strong>${resource.title}</strong> was <span style="color:green">approved</span> and is live!</p>`
      );
    }

    res.json({ message: "Resource approved successfully" });
  } catch (error) {
    console.error("Approve resource error:", error);
    res.status(500).json({ message: "Server error while approving resource." });
  }
};

// ✅ Dashboard stats
export const getDashboardData = async (req, res) => {
  try {
    const resources = await Resource.find({ uploadedBy: req.user._id });

    const stats = {
      totalUploads: resources.length,
      approvedUploads: resources.filter((r) => r.status === "approved").length,
      pendingUploads: resources.filter((r) => r.status === "pending").length,
      rejectedUploads: resources.filter((r) => r.status === "rejected").length,
      totalDownloads: resources.reduce((sum, r) => sum + (r.downloads || 0), 0),
      points: 0,
    };

    const recentUploads = resources
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5)
      .map((r) => ({
        id: r._id,
        title: r.title,
        status: r.status,
        date: r.createdAt,
        downloads: r.downloads || 0,
      }));

    res.json({ stats, recentUploads });
  } catch (error) {
    console.error("Dashboard fetch error:", error);
    res.status(500).json({ message: "Failed to fetch dashboard data" });
  }
};

// ✅ Fetch single resource
export const getResourceById = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id).populate(
      "uploadedBy",
      "alias email"
    );
    if (!resource) return res.status(404).json({ message: "Not found" });

    const isOwner = req.user && resource.uploadedBy?._id.equals(req.user._id);
    if (
      resource.status !== "approved" &&
      (!req.user || (!isOwner && req.user.role !== "admin"))
    ) {
      return res.status(403).json({ message: "Access denied" });
    }

    res.status(200).json(resource);
  } catch (error) {
    res.status(500).json({ message: "Fetch resource failed", error: error.message });
  }
};

// ✅ Fetch all approved resources (with search, filter, pagination)
export const getAllApprovedResources = async (req, res) => {
  try {
    const { search = "", category, subject, sort = "recent", page = 1, limit = 10 } = req.query;

    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 10;
    const skip = (pageNum - 1) * limitNum;

    const query = { status: "approved" };

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
        { subject: { $regex: search, $options: "i" } },
      ];
    }
    if (category) query.category = category;
    if (subject) query.subject = subject;

    const order = sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };

    const [resources, total] = await Promise.all([
      Resource.find(query)
        .populate("uploadedBy", "alias")
        .sort(order)
        .skip(skip)
        .limit(limitNum),
      Resource.countDocuments(query),
    ]);

    res.json({
      resources,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (error) {
    console.error("Error in getAllApprovedResources:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// ✅ Static categories
export const getCategories = async (_req, res) => {
  res.status(200).json([
    { value: "notes", label: "Notes" },
    { value: "assignments", label: "Assignments" },
    { value: "projects", label: "Projects" },
    { value: "papers", label: "Papers" },
  ]);
};

// ✅ Static subjects
export const getSubjects = async (_req, res) => {
  res.status(200).json([
    "mathematics",
    "computer science",
    "biology",
    "physics",
    "chemistry",
    "history",
    "literature",
  ]);
};

// ✅ Update resource
export const updateResource = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) return res.status(404).json({ message: "Not found" });

    let updatedFiles = resource.files || [];
    if (req.file) {
      updatedFiles.push({
        url: `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`,
        originalname: req.file.originalname,
        filename: req.file.filename,
      });
    }

    resource.title = req.body.title || resource.title;
    resource.description = req.body.description || resource.description;
    resource.college = req.body.college || resource.college;
    resource.course = req.body.course || resource.course;
    resource.year = req.body.year || resource.year;
    resource.subject = req.body.subject || resource.subject;
    resource.type = req.body.type || resource.type;
    resource.isProject = req.body.isProject !== undefined ? req.body.isProject === "true" : resource.isProject;
    resource.files = updatedFiles;

    await resource.save();
    res.status(200).json(resource);
  } catch (error) {
    console.error("❌ Error updating resource:", error);
    res.status(500).json({ message: "Error updating resource", error: error.message });
  }
};

// ✅ Delete resource
export const deleteResource = async (req, res) => {
  try {
    const resource = await Resource.findByIdAndDelete(req.params.id);
    if (!resource) return res.status(404).json({ message: "Not found" });

    res.status(200).json({ message: "Resource deleted successfully." });
  } catch (err) {
    console.error("Delete error:", err);
    res.status(500).json({ message: "Server error during deletion." });
  }
};

// ✅ Update status (admin)
export const updateResourceStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    const resource = await Resource.findById(id).populate("uploadedBy", "email name");
    if (!resource) return res.status(404).json({ success: false, message: "Not found" });

    resource.status = status;
    await resource.save();

    if (resource.uploadedBy) {
      await sendEmail(
        resource.uploadedBy.email,
        `Resource ${status}`,
        `Hello ${resource.uploadedBy.name}, your resource "${resource.title}" has been ${status}.`,
        `<p>Hello ${resource.uploadedBy.name}, your resource "<strong>${resource.title}</strong>" has been <strong>${status}</strong> by admin.</p>`
      );
    }

    res.status(200).json({ success: true, message: `Resource ${status}` });
  } catch (error) {
    console.error("❌ Error updating status:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ Download file
export const downloadResourceFile = async (req, res) => {
  try {
    const { resourceId, filename } = req.params;

    const resource = await Resource.findById(resourceId);
    if (!resource) return res.status(404).json({ message: "Resource not found" });

    const fileMeta = (resource.files || []).find((f) => f.filename === filename);
    if (!fileMeta) return res.status(404).json({ message: "File not found" });

    const filePath = path.resolve("uploads", filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "File missing on server" });
    }

    res.download(filePath, fileMeta.originalname, (err) => {
      if (err && !res.headersSent) {
        res.status(500).json({ message: "Download failed" });
      }
    });
  } catch (error) {
    console.error("Download error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ Admin fetch all
export const getAllResourcesForAdmin = async (_req, res) => {
  try {
    const resources = await Resource.find().sort({ createdAt: -1 });
    res.status(200).json(resources);
  } catch (error) {
    res.status(500).json({ message: "Fetch failed", error: error.message });
  }
};

// ✅ Profile data
export const getProfileData = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    const resources = await Resource.find({ uploadedBy: req.user._id }).sort({ createdAt: -1 });

    const approvedCount = resources.filter((r) => r.status === "approved").length;
    const totalDownloads = resources.reduce((sum, r) => sum + (r.downloads || 0), 0);
    const averageRating =
      resources.length > 0
        ? (
            resources.reduce((sum, r) => {
              if (r.ratings?.length) {
                const avg = r.ratings.reduce((s, rt) => s + rt.value, 0) / r.ratings.length;
                return sum + avg;
              }
              return sum;
            }, 0) / resources.length
          ).toFixed(1)
        : 0;

    res.status(200).json({ user, stats: { totalUploads: resources.length, approvedUploads: approvedCount, totalDownloads, averageRating }, resources });
  } catch (error) {
    console.error("Profile fetch failed:", error);
    res.status(500).json({ message: "Profile fetch failed", error: error.message });
  }
};

// ✅ Pending resources
export const getPendingResources = async (_req, res) => {
  try {
    const pending = await Resource.find({ status: "pending" });
    res.status(200).json(pending);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch pending", error: error.message });
  }
};

// ✅ Ratings
export const addRating = async (req, res) => {
  try {
    const { rating } = req.body;
    const { id } = req.params;
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }

    const resource = await Resource.findById(id);
    if (!resource) return res.status(404).json({ message: "Not found" });

    resource.ratings = resource.ratings || [];
    resource.ratings.push({ user: req.user._id, value: rating });
    await resource.save();

    res.status(200).json({ message: "Rating added", resource });
  } catch (error) {
    res.status(500).json({ message: "Error adding rating", error: error.message });
  }
};

// ✅ Comments
export const addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { comment } = req.body;
    if (!comment) return res.status(400).json({ message: "Comment required" });

    const resource = await Resource.findById(id);
    if (!resource) return res.status(404).json({ message: "Not found" });

    const user = await User.findById(req.user._id);

    const newComment = {
      user: req.user._id,
      username: user.name,
      text: comment,
      date: new Date(),
    };

    resource.comments = resource.comments || [];
    resource.comments.push(newComment);
    await resource.save();

    res.status(200).json({ message: "Comment added", comments: resource.comments });
  } catch (error) {
    res.status(500).json({ message: "Error adding comment", error: error.message });
  }
};
