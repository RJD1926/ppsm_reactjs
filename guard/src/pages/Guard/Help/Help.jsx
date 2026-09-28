import React, { useState } from 'react';
import { FiChevronDown, FiChevronUp, FiSearch, FiPhone, FiMail, FiClock } from 'react-icons/fi';
import { usePasses } from '../../../context/PassContext';
import './Help.scss';

const Help = () => {
  const { addToast } = usePasses();

  const [openFaq, setOpenFaq] = useState(null);
  const [searchTopic, setSearchTopic] = useState('');

  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });

  const faqs = [
    {
      q: 'How do I approve a pass?',
      a: 'Go to the Guard Dashboard > Locate any pass with "Pending" status in the Recent Passes table, click the "Action" eye icon, and click the green "Accept & Approve Pass" button to grant clearance.'
    },
    {
      q: 'How do I mark IN/OUT time?',
      a: 'On the Guard Terminal, enter or scan the Pass ID. If the pass is approved, click "Mark Check-In" when the client enters. When the client departs through the gate, search their pass and click "Mark Check-Out".'
    },
    {
      q: 'How do I search and filter passes?',
      a: 'Use the search bar at the top of the Passes or Reports table to search by Pass ID, Client Name, or Company. You can also filter by status (Approved, Active, Pending, Rejected, Used, Expired).'
    },
    {
      q: 'How do I export data?',
      a: 'In the Reports or Passes section, specify your preferred date range or status filters, and click the "Export CSV" or "Apply" button to view and download the manifest.'
    }
  ];

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    addToast('success', 'Your support ticket has been dispatched to Harbor Support.', 'Message Sent');
    setContactForm({ name: '', email: '', subject: '', message: '' });
  };

  const handleClear = () => {
    setContactForm({ name: '', email: '', subject: '', message: '' });
  };

  const filteredFaqs = faqs.filter(
    (f) =>
      f.q.toLowerCase().includes(searchTopic.toLowerCase()) ||
      f.a.toLowerCase().includes(searchTopic.toLowerCase())
  );

  return (
    <div className="ppms-help-page">
      {/* Top Header matching screenshot */}
      <div className="help-top-bar">
        <div className="title-area">
          <h2>Help & Support</h2>
          <p>Find answers, guides, and contact support for PortPass.</p>
        </div>

        <div className="help-search-box">
          <input
            type="text"
            value={searchTopic}
            onChange={(e) => setSearchTopic(e.target.value)}
            placeholder="Search help topics..."
          />
        </div>
      </div>

      <div className="help-main-layout">
        {/* Left Column: FAQs & Quick Guides */}
        <div className="help-left-col">
          {/* FAQ Card */}
          <div className="faq-card">
            <h3>Frequently Asked Questions</h3>
            <div className="faq-list">
              {filteredFaqs.map((faq, idx) => (
                <div key={idx} className="faq-item">
                  <div className="faq-question" onClick={() => toggleFaq(idx)}>
                    <span>{faq.q}</span>
                    {openFaq === idx ? <FiChevronUp /> : <FiChevronDown />}
                  </div>
                  {openFaq === idx && <div className="faq-answer">{faq.a}</div>}
                </div>
              ))}
            </div>
          </div>

          {/* Quick Guides Card matching screenshot */}
          <div className="quick-guides-card">
            <h3>Quick Guides</h3>
            <ul className="guides-list">
              <li>
                <strong>Getting started</strong> — How to approve passes and manage guards.
              </li>
              <li>
                <strong>Visitor details</strong> — Where to find ID proof, contact and IN/OUT times.
              </li>
              <li>
                <strong>Reports</strong> — How to view daily and monthly pass reports.
              </li>
            </ul>
          </div>
        </div>

        {/* Right Column: Contact Support matching screenshot */}
        <div className="help-right-col">
          <div className="contact-support-card">
            <h3>Contact Support</h3>
            <p className="support-sub">
              If you need help that isn't covered in the FAQs, send a message to our support team.
            </p>

            <form onSubmit={handleSendMessage} className="contact-form">
              <div className="field-group">
                <label>Your name</label>
                <input
                  type="text"
                  required
                  value={contactForm.name}
                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                />
              </div>

              <div className="field-group">
                <label>Email</label>
                <input
                  type="email"
                  required
                  value={contactForm.email}
                  onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                />
              </div>

              <div className="field-group">
                <label>Subject</label>
                <input
                  type="text"
                  required
                  value={contactForm.subject}
                  onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                />
              </div>

              <div className="field-group">
                <label>Message</label>
                <textarea
                  rows="4"
                  required
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                ></textarea>
              </div>

              <div className="btn-actions">
                <button type="submit" className="btn-send">
                  Send Message
                </button>
                <button type="button" className="btn-clear" onClick={handleClear}>
                  Clear
                </button>
              </div>
            </form>

            <div className="support-contact-info">
              <p>
                <strong>Phone:</strong> +91 98765 43210
              </p>
              <p>
                <strong>Email:</strong> support@portpass.example
              </p>
              <p>
                <strong>Working hours:</strong> Mon–Fri, 09:00–18:00 IST
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Help;
