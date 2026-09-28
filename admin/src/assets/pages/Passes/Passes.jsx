import React, { useState, useMemo } from "react";
import "./Passes.scss";
import {
  FaSearch,
  FaDownload,
  FaFileExport,
  FaCheckCircle,
  FaTimesCircle,
  FaClock,
  FaBan,
} from "react-icons/fa";

// Dummy Data
const passesData = [
  {
    id: "PP-001",
    visitor: "Rahul Sharma",
    company: "Oceanic Logistics",
    date: "2026-08-01",
    status: "Approved",
  },
  {
    id: "PP-002",
    visitor: "Anjali Mehta",
    company: "BlueWave Shipping",
    date: "2026-08-02",
    status: "Pending",
  },
  {
    id: "PP-003",
    visitor: "Amit Patel",
    company: "CargoTrans Ltd",
    date: "2026-08-02",
    status: "Rejected",
  },
  {
    id: "PP-004",
    visitor: "Sneha Kapoor",
    company: "PortLink Pvt Ltd",
    date: "2026-08-03",
    status: "Expired",
  },
  {
    id: "PP-005",
    visitor: "Vikram Singh",
    company: "MarineCorp",
    date: "2026-08-03",
    status: "Approved",
  },
  {
    id: "PP-006",
    visitor: "Priya Nair",
    company: "HarborTech",
    date: "2026-08-04",
    status: "Pending",
  },
];

// Status Badge Component
const StatusBadge = ({ status }) => {
  return (
    <span className={`badge badge--${status.toLowerCase()}`}>
      {status}
    </span>
  );
};

const Passes = () => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 5;

  // Filter Logic
  const filteredData = useMemo(() => {
    return passesData.filter((item) => {
      const matchesSearch =
        item.visitor.toLowerCase().includes(search.toLowerCase()) ||
        item.company.toLowerCase().includes(search.toLowerCase()) ||
        item.id.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;

      const matchesDate =
        !dateFilter || item.date === dateFilter;

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [search, statusFilter, dateFilter]);

  // Pagination Logic
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  const currentData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Stats
  const stats = {
    total: passesData.length,
    approved: passesData.filter((p) => p.status === "Approved").length,
    pending: passesData.filter((p) => p.status === "Pending").length,
    rejected: passesData.filter((p) => p.status === "Rejected").length,
    expired: passesData.filter((p) => p.status === "Expired").length,
  };

  return (
    <div className="passes">
      {/* Header */}
      <div className="passes__header">
        <h2>Pass Management</h2>
        <div className="passes__actions">
          <button className="btn btn--outline">
            <FaDownload /> Download
          </button>
          <button className="btn btn--primary">
            <FaFileExport /> Export
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="passes__stats">
        <div className="card stat">
          <FaCheckCircle className="icon success" />
          <div>
            <p>Approved</p>
            <h3>{stats.approved}</h3>
          </div>
        </div>

        <div className="card stat">
          <FaClock className="icon warning" />
          <div>
            <p>Pending</p>
            <h3>{stats.pending}</h3>
          </div>
        </div>

        <div className="card stat">
          <FaTimesCircle className="icon danger" />
          <div>
            <p>Rejected</p>
            <h3>{stats.rejected}</h3>
          </div>
        </div>

        <div className="card stat">
          <FaBan className="icon gray" />
          <div>
            <p>Expired</p>
            <h3>{stats.expired}</h3>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="passes__filters">
        <div className="search">
          <FaSearch />
          <input
            type="text"
            placeholder="Search passes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option>All</option>
          <option>Approved</option>
          <option>Pending</option>
          <option>Rejected</option>
          <option>Expired</option>
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
        />
      </div>

      {/* Table */}
      <div className="card table">
        <table>
          <thead>
            <tr>
              <th>Pass ID</th>
              <th>Visitor</th>
              <th>Company</th>
              <th>Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {currentData.map((pass) => (
              <tr key={pass.id}>
                <td>{pass.id}</td>
                <td>{pass.visitor}</td>
                <td>{pass.company}</td>
                <td>{pass.date}</td>
                <td>
                  <StatusBadge status={pass.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        <div className="pagination">
          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((p) => p - 1)}
          >
            Prev
          </button>

          <span>
            {currentPage} / {totalPages}
          </span>

          <button
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};

export default Passes;