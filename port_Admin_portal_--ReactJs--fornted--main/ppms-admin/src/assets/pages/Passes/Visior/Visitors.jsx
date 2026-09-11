import { useState } from "react";
import "./Visitors.scss";
import { FaSearch, FaEye, FaEdit, FaTrash } from "react-icons/fa";

const dummyVisitors = [
  {
    id: "VIS-001",
    name: "Ravi Kumar",
    company: "ABC Logistics",
    phone: "9876543210",
    status: "Active",
    visits: 12,
  },
  {
    id: "VIS-002",
    name: "Anita Sharma",
    company: "Oceanic Corp",
    phone: "9123456780",
    status: "Inactive",
    visits: 4,
  },
  {
    id: "VIS-003",
    name: "John Mathew",
    company: "Port Authority",
    phone: "9988776655",
    status: "Active",
    visits: 9,
  },
];

const Visitors = () => {
  const [search, setSearch] = useState("");
  const [selectedVisitor, setSelectedVisitor] = useState(null);
  const [modalType, setModalType] = useState("");

  const filteredVisitors = dummyVisitors.filter((visitor) =>
    visitor.name.toLowerCase().includes(search.toLowerCase())
  );

  const openModal = (visitor, type) => {
    setSelectedVisitor(visitor);
    setModalType(type);
  };

  const closeModal = () => {
    setSelectedVisitor(null);
    setModalType("");
  };

  return (
    <div className="visitors">
      {/* Header */}
      <div className="visitors__header">
        <h2>Visitors Management</h2>

        <div className="visitors__search">
          <FaSearch />
          <input
            type="text"
            placeholder="Search visitors..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="visitors__table">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Company</th>
              <th>Phone</th>
              <th>Status</th>
              <th>Visits</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredVisitors.map((visitor) => (
              <tr key={visitor.id}>
                <td>{visitor.id}</td>
                <td>{visitor.name}</td>
                <td>{visitor.company}</td>
                <td>{visitor.phone}</td>
                <td>
                  <span
                    className={`badge ${
                      visitor.status === "Active"
                        ? "badge--success"
                        : "badge--danger"
                    }`}
                  >
                    {visitor.status}
                  </span>
                </td>
                <td>{visitor.visits}</td>

                <td className="actions">
                  <button onClick={() => openModal(visitor, "view")}>
                    <FaEye />
                  </button>

                  <button onClick={() => openModal(visitor, "edit")}>
                    <FaEdit />
                  </button>

                  <button onClick={() => openModal(visitor, "delete")}>
                    <FaTrash />
                  </button>

                  <button
                    className="history"
                    onClick={() => openModal(visitor, "history")}
                  >
                    History
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* MODALS */}
      {selectedVisitor && (
        <div className="modal">
          <div className="modal__content">
            <span className="close" onClick={closeModal}>
              &times;
            </span>

            {/* VIEW */}
            {modalType === "view" && (
              <>
                <h3>Visitor Details</h3>
                <p><strong>ID:</strong> {selectedVisitor.id}</p>
                <p><strong>Name:</strong> {selectedVisitor.name}</p>
                <p><strong>Company:</strong> {selectedVisitor.company}</p>
                <p><strong>Phone:</strong> {selectedVisitor.phone}</p>
                <p><strong>Status:</strong> {selectedVisitor.status}</p>
              </>
            )}

            {/* EDIT */}
            {modalType === "edit" && (
              <>
                <h3>Edit Visitor</h3>
                <input type="text" defaultValue={selectedVisitor.name} />
                <input type="text" defaultValue={selectedVisitor.company} />
                <input type="text" defaultValue={selectedVisitor.phone} />
                <button className="btn primary">Save Changes</button>
              </>
            )}

            {/* DELETE */}
            {modalType === "delete" && (
              <>
                <h3>Delete Visitor</h3>
                <p>Are you sure you want to delete this visitor?</p>
                <button className="btn danger">Delete</button>
                <button className="btn" onClick={closeModal}>
                  Cancel
                </button>
              </>
            )}

            {/* HISTORY */}
            {modalType === "history" && (
              <>
                <h3>Visitor History</h3>
                <ul>
                  <li>Visited on 12 Aug 2026</li>
                  <li>Visited on 01 Aug 2026</li>
                  <li>Visited on 20 Jul 2026</li>
                </ul>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Visitors;