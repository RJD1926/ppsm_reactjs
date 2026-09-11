import React, { useState } from 'react';
import {
  FiUsers,
  FiUserPlus,
  FiSearch,
  FiEdit,
  FiTrash2,
  FiEye,
  FiClock,
  FiCheck,
  FiBriefcase,
  FiMail,
  FiPhone
} from 'react-icons/fi';
import Card from '../../../components/Card/Card';
import Button from '../../../components/Button/Button';
import SearchBar from '../../../components/SearchBar/SearchBar';
import Pagination from '../../../components/Pagination/Pagination';
import Modal from '../../../components/Modal/Modal';
import StatusBadge from '../../../components/StatusBadge/StatusBadge';
import { usePasses } from '../../../context/PassContext';
import './Clients.scss';

const Clients = () => {
  const { clients, passes, addClient, updateClient, deleteClient } = usePasses();

  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Modals
  const [selectedClient, setSelectedClient] = useState(null);
  const [editClient, setEditClient] = useState(null);
  const [deleteClientId, setDeleteClientId] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const [newClientForm, setNewClientForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    role: 'Logistics Contractor'
  });

  const filteredClients = clients.filter((c) => {
    return (
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.id.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const totalPages = Math.ceil(filteredClients.length / itemsPerPage) || 1;
  const paginatedClients = filteredClients.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleAddSubmit = (e) => {
    e.preventDefault();
    addClient(newClientForm);
    setShowAddModal(false);
    setNewClientForm({
      name: '',
      email: '',
      phone: '',
      company: '',
      role: 'Logistics Contractor'
    });
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (editClient) {
      updateClient(editClient.id, editClient);
      setEditClient(null);
    }
  };

  const handleDeleteConfirm = () => {
    if (deleteClientId) {
      deleteClient(deleteClientId);
      setDeleteClientId(null);
    }
  };

  // Passes belonging to selected client
  const clientPasses = selectedClient
    ? passes.filter((p) => p.email?.toLowerCase() === selectedClient.email?.toLowerCase() || p.clientName === selectedClient.name)
    : [];

  return (
    <div className="ppms-clients-page">
      <div className="page-heading">
        <div>
          <h2>Client Directory</h2>
          <p>Manage verified maritime contractors, shipping crew, inspectors, and logistics agents.</p>
        </div>
        <Button
          variant="primary"
          size="sm"
          icon={FiUserPlus}
          onClick={() => setShowAddModal(true)}
        >
          Add New Client
        </Button>
      </div>

      <Card
        title="Registered Clients"
        subtitle={`Total of ${filteredClients.length} clients registered in system`}
        action={
          <SearchBar
            value={searchQuery}
            onChange={(v) => {
              setSearchQuery(v);
              setCurrentPage(1);
            }}
            placeholder="Search by client name, email, company..."
          />
        }
        noPadding
      >
        <div className="table-responsive">
          <table className="ppms-data-table">
            <thead>
              <tr>
                <th>Client ID</th>
                <th>Full Name</th>
                <th>Company</th>
                <th>Designated Role</th>
                <th>Total Passes</th>
                <th>Status</th>
                <th>Joined Date</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedClients.length > 0 ? (
                paginatedClients.map((client) => (
                  <tr key={client.id}>
                    <td>
                      <span className="client-id-badge">{client.id}</span>
                    </td>
                    <td>
                      <div className="client-name-cell">
                        <strong>{client.name}</strong>
                        <span className="sub">{client.email}</span>
                      </div>
                    </td>
                    <td>
                      <span className="company-text">{client.company}</span>
                    </td>
                    <td>{client.role}</td>
                    <td>
                      <span className="passes-count-pill">{client.passesCount} passes</span>
                    </td>
                    <td>
                      <span className="active-tag">Active</span>
                    </td>
                    <td>{client.joinedDate}</td>
                    <td className="text-right">
                      <div className="client-actions-group">
                        <button
                          type="button"
                          className="action-btn view"
                          onClick={() => setSelectedClient(client)}
                          title="View Client History"
                        >
                          <FiEye />
                        </button>
                        <button
                          type="button"
                          className="action-btn edit"
                          onClick={() => setEditClient(client)}
                          title="Edit Client"
                        >
                          <FiEdit />
                        </button>
                        <button
                          type="button"
                          className="action-btn delete"
                          onClick={() => setDeleteClientId(client.id)}
                          title="Delete Client"
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="empty-table-cell">
                    No client records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filteredClients.length}
          itemsPerPage={itemsPerPage}
        />
      </Card>

      {/* Add Client Modal */}
      {showAddModal && (
        <Modal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          title="Register New Client"
          subtitle="Add a contractor, inspector, or shipping crew member to directory"
        >
          <form onSubmit={handleAddSubmit} className="client-form-modal">
            <div className="form-group">
              <label>Full Legal Name</label>
              <input
                type="text"
                required
                value={newClientForm.name}
                onChange={(e) => setNewClientForm({ ...newClientForm, name: e.target.value })}
                placeholder="e.g. Captain Marcus Vance"
              />
            </div>
            <div className="form-group">
              <label>Company / Shipping Line</label>
              <input
                type="text"
                required
                value={newClientForm.company}
                onChange={(e) => setNewClientForm({ ...newClientForm, company: e.target.value })}
                placeholder="e.g. Maersk Logistics"
              />
            </div>
            <div className="form-group">
              <label>Official Email</label>
              <input
                type="email"
                required
                value={newClientForm.email}
                onChange={(e) => setNewClientForm({ ...newClientForm, email: e.target.value })}
                placeholder="m.vance@company.com"
              />
            </div>
            <div className="form-group">
              <label>Contact Phone</label>
              <input
                type="tel"
                required
                value={newClientForm.phone}
                onChange={(e) => setNewClientForm({ ...newClientForm, phone: e.target.value })}
                placeholder="+1 (555) 012-3456"
              />
            </div>
            <div className="form-group">
              <label>Role</label>
              <input
                type="text"
                required
                value={newClientForm.role}
                onChange={(e) => setNewClientForm({ ...newClientForm, role: e.target.value })}
                placeholder="e.g. Vessel Master / Senior Inspector"
              />
            </div>
            <div className="modal-actions-row">
              <Button variant="outline" size="sm" onClick={() => setShowAddModal(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Client
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Client Modal */}
      {editClient && (
        <Modal
          isOpen={Boolean(editClient)}
          onClose={() => setEditClient(null)}
          title={`Edit Client: ${editClient.name}`}
          subtitle={`Client ID: ${editClient.id}`}
        >
          <form onSubmit={handleEditSubmit} className="client-form-modal">
            <div className="form-group">
              <label>Full Legal Name</label>
              <input
                type="text"
                required
                value={editClient.name}
                onChange={(e) => setEditClient({ ...editClient, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Company / Shipping Line</label>
              <input
                type="text"
                required
                value={editClient.company}
                onChange={(e) => setEditClient({ ...editClient, company: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Official Email</label>
              <input
                type="email"
                required
                value={editClient.email}
                onChange={(e) => setEditClient({ ...editClient, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Contact Phone</label>
              <input
                type="tel"
                value={editClient.phone || ''}
                onChange={(e) => setEditClient({ ...editClient, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Role</label>
              <input
                type="text"
                value={editClient.role}
                onChange={(e) => setEditClient({ ...editClient, role: e.target.value })}
              />
            </div>
            <div className="modal-actions-row">
              <Button variant="outline" size="sm" onClick={() => setEditClient(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Changes
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Client Details & History Modal */}
      {selectedClient && (
        <Modal
          isOpen={Boolean(selectedClient)}
          onClose={() => setSelectedClient(null)}
          title={`Client Profile: ${selectedClient.name}`}
          subtitle={`${selectedClient.company} • ${selectedClient.id}`}
          footer={
            <Button variant="outline" size="sm" onClick={() => setSelectedClient(null)}>
              Close
            </Button>
          }
        >
          <div className="client-profile-modal-view">
            <div className="profile-info-strip">
              <div className="info-field">
                <span className="lbl">Email</span>
                <span className="val">{selectedClient.email}</span>
              </div>
              <div className="info-field">
                <span className="lbl">Phone</span>
                <span className="val">{selectedClient.phone || 'N/A'}</span>
              </div>
              <div className="info-field">
                <span className="lbl">Role</span>
                <span className="val">{selectedClient.role}</span>
              </div>
              <div className="info-field">
                <span className="lbl">Joined Date</span>
                <span className="val">{selectedClient.joinedDate}</span>
              </div>
            </div>

            <h4 className="passes-history-title">Passes & Clearance History</h4>
            {clientPasses.length > 0 ? (
              <div className="client-passes-list">
                {clientPasses.map((p) => (
                  <div key={p.id} className="client-pass-row">
                    <div className="pass-meta">
                      <strong className="pid">{p.id}</strong>
                      <span className="ptype">{p.passType}</span>
                      <span className="gate">{p.gate}</span>
                    </div>
                    <div className="pass-dates">
                      <span>{p.validFrom}</span>
                    </div>
                    <StatusBadge status={p.status} size="sm" />
                  </div>
                ))}
              </div>
            ) : (
              <p className="no-passes-msg">No individual passes logged under this client yet.</p>
            )}
          </div>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      {deleteClientId && (
        <Modal
          isOpen={Boolean(deleteClientId)}
          onClose={() => setDeleteClientId(null)}
          title="Delete Client Record"
          subtitle="Are you sure you want to remove this client from the registry?"
          footer={
            <div className="modal-actions-row">
              <Button variant="outline" size="sm" onClick={() => setDeleteClientId(null)}>
                Cancel
              </Button>
              <Button variant="danger" size="sm" onClick={handleDeleteConfirm}>
                Confirm Delete
              </Button>
            </div>
          }
        >
          <p>
            This action will remove client <strong>{deleteClientId}</strong> from active registry. Previous historical logs will remain archived for maritime compliance.
          </p>
        </Modal>
      )}
    </div>
  );
};

export default Clients;
