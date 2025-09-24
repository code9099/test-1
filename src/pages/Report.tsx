import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import IssueReportForm from "@/components/report/IssueReportForm";
import { useAuth } from "@/contexts/AuthContext";

const Report = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  
  // Check if user is authenticated
  useEffect(() => {
    if (!loading && !user) {
      navigate("/login");
    }
  }, [user, loading, navigate]);
  
  return (
    <div className="max-w-4xl mx-auto py-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Report an Issue</h1>
        <p className="text-muted-foreground">
          Submit your complaint to the relevant government department or your local representative
        </p>
      </div>
      
      <IssueReportForm />
    </div>
  );
};

export default Report;
