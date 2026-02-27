import { Navigate, Route, Routes } from "react-router-dom";
import ServiceCallsListPage from "../features/serviceCalls/ServiceCallsListPage";
import NewCallPage from "../features/serviceCalls/NewCallPage";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/service-calls" replace />} />

      <Route path="/service-calls" element={<ServiceCallsListPage />} />
      <Route path="/service-calls/new" element={<NewCallPage />} />
      <Route path="/service-calls/:id" element={<NewCallPage />} />

      {/* placeholder routes so your nav doesn't 404 */}
      <Route path="/documents" element={<div className="card"><div className="cardTitle">Documents</div><div className="cardBody">Documents Section</div></div>} />
      <Route path="/troubleshoot" element={<div className="card"><div className="cardTitle">Troubleshoot</div><div className="cardBody">Troubleshoot Tree Section</div></div>} />
    </Routes>
  );
}
