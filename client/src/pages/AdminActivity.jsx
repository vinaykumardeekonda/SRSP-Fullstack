import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import axiosInstance from "../axiosConfig";
import {
  Search, Download, Upload, CheckCircle, XCircle, Users, Activity, Loader2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const AdminActivity = () => {
  const { isAdmin, user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterAction, setFilterAction] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");

  useEffect(() => {
    if (!isAdmin) {
      toast({
        variant: "destructive",
        title: "Access Denied",
        description: "You do not have administrative privileges.",
      });
      navigate("/dashboard");
    }
  }, [isAdmin, navigate, toast]);

  useEffect(() => {
    if (!isAdmin) return;
    setLoading(true);
    const token = localStorage.getItem("token");
    console.log("AdminActivity: Fetching logs with params:", { page, limit: 10, sortBy, sortOrder });
    console.log("AdminActivity: Auth token:", token ? token.substring(0, 10) + '...' : 'No token');
    axiosInstance
      .get("/api/activity-logs/my", {
        params: { page, limit: 10, sortBy, sortOrder }
      })
      .then(res => {
        console.log("AdminActivity: Logs response:", JSON.stringify(res.data, null, 2));
        const { logs, totalPages } = res.data;
        if (!Array.isArray(logs)) {
          console.warn("AdminActivity: Logs is not an array:", logs);
          setLogs([]);
        } else {
          setLogs(logs);
        }
        setTotalPages(Number(totalPages) || 1);
        setError(null);
        toast({
          title: "Activity logs loaded",
          description: `Fetched ${logs.length} activity logs for page ${page}.`,
        });
      })
      .catch(err => {
        console.error("AdminActivity: Fetch error:", {
          message: err.message,
          status: err.response?.status,
          data: err.response?.data,
          headers: err.response?.headers
        });
        setLogs([]);
        setError(err.response?.data?.message || "Failed to fetch activity logs.");
        toast({
          variant: "destructive",
          title: "Failed to load activity logs",
          description: err.response?.data?.message || "Something went wrong. Please try again.",
        });
      })
      .finally(() => setLoading(false));
  }, [isAdmin, page, sortBy, sortOrder, toast]);

  const getActionIcon = (action) => {
    switch (action) {
      case "upload": return <Upload className="w-4 h-4" />;
      case "approval": return <CheckCircle className="w-4 h-4" />;
      case "rejection": return <XCircle className="w-4 h-4" />;
      case "download": return <Download className="w-4 h-4" />;
      case "login": return <Users className="w-4 h-4" />;
      case "registration": return <Users className="w-4 h-4" />;
      default: return <Activity className="w-4 h-4" />;
    }
  };

  const getActionBadge = (action) => {
    switch (action) {
      case "upload": return <Badge className="bg-primary/10 text-primary">Upload</Badge>;
      case "approval": return <Badge className="bg-green-500/10 text-green-500">Approval</Badge>;
      case "rejection": return <Badge className="bg-red-500/10 text-red-500">Rejection</Badge>;
      case "download": return <Badge className="bg-blue-500/10 text-blue-500">Download</Badge>;
      case "login": return <Badge className="bg-green-500/10 text-green-500">Login</Badge>;
      case "registration": return <Badge className="bg-purple-500/10 text-purple-500">Registration</Badge>;
      default: return <Badge variant="secondary">{action}</Badge>;
    }
  };

  const filteredLogs = logs.filter(log => {
    const details = (log.details || "").toLowerCase();
    const userName = (log.performedBy?.name || "").toLowerCase();
    const userEmail = (log.performedBy?.email || "").toLowerCase();
    const action = log.action;
    const timestamp = log.createdAt || "";

    const matchesSearch = details.includes(searchQuery.toLowerCase()) ||
      userName.includes(searchQuery.toLowerCase()) ||
      userEmail.includes(searchQuery.toLowerCase());

    const matchesAction = !filterAction || filterAction === "all" || action === filterAction;
    const matchesDate = !filterDate || (timestamp.startsWith(filterDate));

    return matchesSearch && matchesAction && matchesDate;
  });

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return "N/A";
    return new Date(timestamp).toLocaleString("en-US", {
      year: "numeric", month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit", second: "2-digit"
    });
  };

  const exportLogs = () => {
    const csv =
      "data:text/csv;charset=utf-8," +
      "Timestamp,Action,User,Details,Resource\n" +
      filteredLogs
        .map(log =>
          `"${formatTimestamp(log.createdAt)}","${log.action}","${log.performedBy?.email || 'N/A'}","${log.details || 'N/A'}","${log.targetResource?.title || log.targetResource || 'N/A'}"`
        )
        .join("\n");

    const encodedUri = encodeURI(csv);
    const link = document.createElement("a");
    link.setAttribute(
      "download",
      `user_activity_logs_${new Date().toISOString().split("T")[0]}.csv`
    );
    link.setAttribute("href", encodedUri);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="animate-spin w-6 h-6 text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading activity logs...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-bold mb-4">Unable to load activity logs</h2>
          <p className="text-muted-foreground mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>Retry</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 gradient-text">User Activity</h1>
          <p className="text-muted-foreground text-lg">
            Monitor your activities and interactions on the platform
          </p>
        </div>

        <Card className="card-floating mb-8">
          <CardContent className="p-6">
            <div className="grid lg:grid-cols-5 gap-4">
              <div className="lg:col-span-1 relative">
                <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search activity logs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={filterAction} onValueChange={setFilterAction}>
                <SelectTrigger>
                  <SelectValue placeholder="All Actions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Actions</SelectItem>
                  <SelectItem value="upload">Uploads</SelectItem>
                  <SelectItem value="approval">Approvals</SelectItem>
                  <SelectItem value="rejection">Rejections</SelectItem>
                  <SelectItem value="download">Downloads</SelectItem>
                  <SelectItem value="login">Logins</SelectItem>
                  <SelectItem value="registration">Registrations</SelectItem>
                </SelectContent>
              </Select>
              <Input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
              />
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger>
                  <SelectValue placeholder="Sort By" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="createdAt">Date</SelectItem>
                  <SelectItem value="action">Action</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sortOrder} onValueChange={setSortOrder}>
                <SelectTrigger>
                  <SelectValue placeholder="Sort Order" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="desc">Descending</SelectItem>
                  <SelectItem value="asc">Ascending</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-between items-center mt-4">
              <Button onClick={exportLogs} variant="outline" className="gap-2">
                <Download className="w-4 h-4" />
                Export CSV
              </Button>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  disabled={page === 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  disabled={page === totalPages}
                  onClick={() => setPage(p => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-floating">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                User Activity
              </div>
              <Badge variant="secondary">{filteredLogs.length} entries</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredLogs.map((log) => (
                <div
                  key={log._id}
                  className="flex items-center gap-4 p-4 bg-secondary/30 rounded-lg hover:bg-secondary/50 transition-colors"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                      {getActionIcon(log.action)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        {getActionBadge(log.action)}
                        <span className="text-sm text-muted-foreground">
                          {formatTimestamp(log.createdAt)}
                        </span>
                      </div>
                      <p className="font-medium mb-1">{log.details || 'No details'}</p>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div>
                          <span className="font-medium">User:</span> {log.performedBy?.email || 'N/A'} ({log.performedBy?.name || 'N/A'})
                        </div>
                        <div>
                          <span className="font-medium">Resource:</span>
                          <span className="text-primary ml-1">{log.targetResource?.title || log.targetResource || 'N/A'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {filteredLogs.length === 0 && (
                <div className="text-center py-12">
                  <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">No activity logs found</h3>
                  <p className="text-muted-foreground mb-6">
                    Try adjusting your search criteria or check back later.
                  </p>
                  <Button variant="outline" onClick={() => {
                    setSearchQuery("");
                    setFilterAction("all");
                    setFilterDate("");
                  }}>
                    Clear Filters
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-4 gap-6 mt-8">
          <Card className="card-floating">
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-primary">
                {logs.filter(log => log.action === "upload").length}
              </div>
              <div className="text-sm text-muted-foreground">Total Uploads</div>
            </CardContent>
          </Card>

          <Card className="card-floating">
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-green-500">
                {logs.filter(log => log.action === "approval").length}
              </div>
              <div className="text-sm text-muted-foreground">Approvals</div>
            </CardContent>
          </Card>

          <Card className="card-floating">
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-blue-500">
                {logs.filter(log => log.action === "download").length}
              </div>
              <div className="text-sm text-muted-foreground">Downloads</div>
            </CardContent>
          </Card>

          <Card className="card-floating">
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-purple-500">
                {logs.filter(log => log.action === "registration").length}
              </div>
              <div className="text-sm text-muted-foreground">New Users</div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminActivity;