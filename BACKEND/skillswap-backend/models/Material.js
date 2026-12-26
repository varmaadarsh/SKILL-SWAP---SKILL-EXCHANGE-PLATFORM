import mongoose from "mongoose"

const materialSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    moduleId: { type: mongoose.Schema.Types.ObjectId, default: null },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: "", trim: true, maxlength: 1000 },
    topic: { type: String, default: "", trim: true, maxlength: 160 },
    subtopic: { type: String, default: "", trim: true, maxlength: 160 },
    type: {
      type: String,
      enum: ["pdf", "doc", "ppt", "image", "video", "notes", "slides", "code", "link", "recording"],
      default: "pdf",
    },
    url: { type: String, required: true, trim: true },
    originalName: { type: String, default: "" },
    mimeType: { type: String, default: "" },
    fileSize: { type: Number, default: 0 },
    storage: { type: String, enum: ["cloudinary", "local", "link"], default: "local" },
    isPrivate: { type: Boolean, default: true },
  },
  { timestamps: true }
)

const Material = mongoose.model("Material", materialSchema)

export default Material
