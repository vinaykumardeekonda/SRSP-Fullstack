// client/src/pages/Upload.jsx
import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload as UploadIcon, Shield, CheckCircle, AlertCircle, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { uploadResource, getSubjects } from "../api/resource";

const Upload = () => {
  const { isAdmin, user } = useAuth();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "notes", // Fixed: always "notes"
    subject: "",
    file: null,
  });
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [newSubject, setNewSubject] = useState("");
  const [showNewSubject, setShowNewSubject] = useState(false);
  const [subjects, setSubjects] = useState([]);
  const [isFetchingData, setIsFetchingData] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const { toast } = useToast();

  // Fetch subjects on mount
  useEffect(() => {
    const fetchSubjects = async () => {
      setIsFetchingData(true);
      try {
        const response = await getSubjects();
        const subjectsData = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response)
          ? response
          : [];

        setSubjects(subjectsData);
      } catch (error) {
        console.error("Failed to fetch subjects:", error);
        setFetchError("Could not load subjects.");
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load subjects.",
        });
        setSubjects([]);
      } finally {
        setIsFetchingData(false);
      }
    };

    fetchSubjects();
  }, [toast]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setFormData((prev) => ({ ...prev, file }));
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddNewSubject = () => {
    if (!newSubject.trim()) return;

    const subjectValue = newSubject.trim().toLowerCase();
    setSubjects((prev) => [...prev, subjectValue]);
    setFormData((prev) => ({ ...prev, subject: subjectValue }));
    setNewSubject("");
    setShowNewSubject(false);

    toast({
      title: "Subject added",
      description: `"${newSubject}" is now available.`,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.file || !formData.subject) return;

    setIsUploading(true);

    try {
      await uploadResource({
        title: formData.title,
        description: formData.description,
        category: "notes", // Always fixed
        subject: formData.subject,
        file: formData.file,
        uploadedBy: user.email,
      });

      toast({
        title: "Upload successful!",
        description: "Your notes are under review.",
      });

      setUploadSuccess(true);

      // Reset form after 3 seconds
      setTimeout(() => {
        setUploadSuccess(false);
        setFormData({
          title: "",
          description: "",
          category: "notes",
          subject: "",
          file: null,
        });
        const fileInput = document.getElementById("file-upload");
        if (fileInput) fileInput.value = "";
      }, 3000);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: error.response?.data?.message || "Please try again.",
      });
    } finally {
      setIsUploading(false);
    }
  };

  // ————————————————————————
  // Render States
  // ————————————————————————

  if (!user) return null;

  if (isAdmin) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="max-w-2xl mx-auto px-4">
          <Card className="card-floating text-center">
            <CardContent className="py-12">
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <Shield className="w-10 h-10 text-primary" />
              </div>
              <h1 className="text-3xl font-bold mb-4">Admin Access Restricted</h1>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Admins cannot upload notes. Use the Admin Panel to manage submissions.
              </p>
              <Button variant="outline" onClick={() => (window.location.href = "/admin")}>
                Go to Admin Panel
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (isFetchingData) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="max-w-2xl mx-auto px-4">
          <Card className="card-floating text-center">
            <CardContent className="py-12">
              <p>Loading subjects...</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="max-w-2xl mx-auto px-4">
          <Card className="card-floating text-center">
            <CardContent className="py-12">
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertCircle className="w-10 h-10 text-red-500" />
              </div>
              <h1 className="text-3xl font-bold mb-4">Error</h1>
              <p className="text-muted-foreground mb-6">{fetchError}</p>
              <Button variant="outline" onClick={() => window.location.reload()}>
                Try Again
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (uploadSuccess) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="max-w-2xl mx-auto px-4">
          <Card className="card-floating text-center">
            <CardContent className="py-12">
              <div className="w-20 h-20 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-10 h-10 text-success" />
              </div>
              <h1 className="text-3xl font-bold mb-4">Upload Successful!</h1>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Your notes "<strong>{formData.title}</strong>" have been submitted for review.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button onClick={() => setUploadSuccess(false)} variant="glow">
                  Upload Another
                </Button>
                <Button variant="outline" onClick={() => (window.location.href = "/dashboard")}>
                  Go to Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // ————————————————————————
  // Main Upload Form
  // ————————————————————————

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-2xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 gradient-text">Upload Notes</h1>
          <p className="text-muted-foreground text-lg">
            Share your study notes to help others learn
          </p>
        </div>

        <Card className="card-floating">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UploadIcon className="w-5 h-5" />
              Upload Notes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Hidden input for category */}
              <input type="hidden" name="category" value="notes" />

              {/* Category: Fixed Display */}
              <div className="space-y-2">
                <Label>Category</Label>
                <div className="p-3 bg-muted rounded-md font-medium text-sm text-foreground">
                  Notes
                </div>
              </div>

              {/* Title */}
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="e.g., Data Structures - Trees & Graphs"
                  value={formData.title}
                  onChange={(e) => handleInputChange("title", e.target.value)}
                  required
                  className="transition-all focus:scale-105"
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="What topics do these notes cover? How will they help students?"
                  value={formData.description}
                  onChange={(e) => handleInputChange("description", e.target.value)}
                  required
                  className="min-h-24 transition-all focus:scale-105"
                />
              </div>

              {/* Subject Selection */}
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                {!showNewSubject ? (
                  <div className="flex gap-2">
                    <Select
                      value={formData.subject}
                      onValueChange={(value) =>
                        value === "add-new" ? setShowNewSubject(true) : handleInputChange("subject", value)
                      }
                    >
                      <SelectTrigger className="flex-1 transition-all focus:scale-105">
                        <SelectValue placeholder="Select subject" />
                      </SelectTrigger>
                      <SelectContent>
                        {subjects.length > 0 ? (
                          subjects.map((subject) => (
                            <SelectItem key={subject} value={subject}>
                              {subject.charAt(0).toUpperCase() + subject.slice(1)}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="no-subjects" disabled>
                            No subjects available
                          </SelectItem>
                        )}
                        <SelectItem value="add-new">
                          <div className="flex items-center gap-2">
                            <Plus className="w-4 h-4" />
                            Add New Subject
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Input
                      placeholder="Enter new subject"
                      value={newSubject}
                      onChange={(e) => setNewSubject(e.target.value)}
                      className="flex-1"
                      autoFocus
                    />
                    <Button size="sm" onClick={handleAddNewSubject}>
                      Add
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setShowNewSubject(false)}>
                      Cancel
                    </Button>
                  </div>
                )}
              </div>

              {/* File Upload */}
              <div className="space-y-2">
                <Label htmlFor="file-upload">Upload File</Label>
                <Input
                  id="file-upload"
                  type="file"
                  onChange={handleFileChange}
                  required
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.zip,.rar"
                  className="transition-all focus:scale-105"
                />
                <p className="text-xs text-muted-foreground">
                  Supported: PDF, DOC, PPT, TXT, ZIP, RAR (Max 50MB)
                </p>
              </div>

              {/* Review Info */}
              <div className="p-4 bg-accent/50 rounded-lg text-sm">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-warning mt-0.5" />
                  <div>
                    <h4 className="font-medium mb-1">Review Process</h4>
                    <ul className="text-muted-foreground space-y-1">
                      <li>• All notes are reviewed by admins</li>
                      <li>• Review takes 24–48 hours</li>
                      <li>• You’ll be notified on the dashboard</li>
                      <li>• Ensure content is original and helpful</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                className="w-full"
                variant="glow"
                size="lg"
                disabled={isUploading || !formData.title || !formData.description || !formData.subject || !formData.file}
              >
                {isUploading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Uploading...
                  </div>
                ) : (
                  <>
                    <UploadIcon className="w-4 h-4" />
                    Upload Notes
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Upload;