import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Trash2, 
  Phone, 
  Mail, 
  KeyRound, 
  ShieldAlert, 
  UserPlus,
  AlertCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const EmergencyContacts: React.FC = () => {
  const { 
    contacts, 
    addContact, 
    deleteContact 
  } = useApp();

  // Contact Form Fields
  const [cName, setCName] = useState('');
  const [cRelationship, setCRelationship] = useState('Spouse');
  const [cRole, setCRole] = useState<'Emergency Contact' | 'Trusted Heir' | 'Executor'>('Emergency Contact');
  const [cPriorityLevel, setCPriorityLevel] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [cPhone, setCPhone] = useState('');
  const [cEmail, setCEmail] = useState('');

  // Programmatically purge default/demo/placeholder contacts
  useEffect(() => {
    const defaultNames = ['Sarah Jenkins', 'Marcus Jenkins', 'Jane Jenkins', 'Marcus Aurelius', 'Jane Doe'];
    const defaultEmails = ['sarah@philosophy.com', 'marcus@philosophy.com', 'marcus@mail.com', 'jane@philosophy.com', 'test@example.com'];
    const defaultPhones = ['+1 (555) 019-2834', '+1 (555) 019-2835', '555-019-2834', '+1 (555) 002-3921'];

    contacts.forEach(contact => {
      const isDefaultName = defaultNames.some(name => contact.name.toLowerCase().includes(name.toLowerCase()));
      const isDefaultEmail = defaultEmails.some(email => contact.email.toLowerCase() === email.toLowerCase());
      const isDefaultPhone = defaultPhones.some(phone => contact.phone.includes(phone));
      
      if (isDefaultName || isDefaultEmail || isDefaultPhone) {
        deleteContact(contact.id);
      }
    });
  }, [contacts, deleteContact]);

  // All contacts are shown here now. Default migrated records might missing role/priority.
  const emergencyContacts = contacts.filter(c => 
    !['sarah jenkins', 'marcus jenkins', 'jane jenkins', 'marcus aurelius', 'jane doe'].includes(c.name.toLowerCase()) &&
    !['sarah@philosophy.com', 'marcus@philosophy.com', 'marcus@mail.com', 'jane@philosophy.com', 'test@example.com'].includes(c.email.toLowerCase())
  );

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName || !cEmail) return;

    addContact({
      name: cName,
      relationship: cRelationship,
      phone: cPhone,
      email: cEmail,
      isEmergencyContact: true,
      role: cRole,
      priorityLevel: cPriorityLevel
    });

    setCName('');
    setCPhone('');
    setCEmail('');
    setCRole('Emergency Contact');
    setCPriorityLevel('Medium');
  };

  const getPriorityColor = (level?: string) => {
    switch (level) {
      case 'High': return 'text-rose-400 bg-rose-500/10 border-rose-500/25';
      case 'Medium': return 'text-amber-400 bg-amber-500/10 border-amber-500/25';
      case 'Low': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25';
      default: return 'text-slate-400 bg-slate-500/10 border-slate-500/25';
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-slate-900 via-brand-950/10 to-slate-900 border border-slate-800/80 rounded-3xl p-6 relative overflow-hidden shadow-xl">
        <div className="absolute top-0 right-0 bg-brand-500/5 w-64 h-64 rounded-full blur-3xl pointer-events-none" />
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Users className="text-brand-400 w-6.5 h-6.5" /> People &amp; Contacts
          </h2>
          <p className="text-xs text-slate-400">
            Designate trusted people, heirs, and executors authorized to access your critical records.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left/Middle Column: List of Contacts */}
        <div className="lg:col-span-2 glass-card p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-200 mb-6 flex items-center gap-2 border-b border-slate-900 pb-3">
              <ShieldAlert className="w-4.5 h-4.5 text-brand-400" /> Authorized Contingency Access List
            </h3>

            <div className="space-y-4">
              {emergencyContacts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center space-y-3 bg-slate-900/10 border border-slate-800/40 rounded-2xl">
                  <div className="p-3 bg-slate-950/60 text-slate-600 rounded-2xl">
                    <Users className="w-8 h-8" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-400">No contacts added yet.</h4>
                  </div>
                </div>
              ) : (
                emergencyContacts.map(contact => (
                  <div 
                    key={contact.id}
                    className="p-4 bg-slate-950/40 border border-slate-900 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:border-slate-800/80 transition-colors"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-bold text-white leading-none">{contact.name}</p>
                        <span className="text-[9px] bg-brand-500/10 text-brand-400 border border-brand-500/25 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                          {contact.relationship}
                        </span>
                        <span className="text-[9px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/25 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                          {contact.role || 'Emergency Contact'}
                        </span>
                        <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider border ${getPriorityColor(contact.priorityLevel)}`}>
                          Priority: {contact.priorityLevel || 'Medium'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10px] text-slate-500">
                        <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-slate-600" /> {contact.phone || 'No phone listed'}</span>
                        <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5 text-slate-600" /> {contact.email}</span>
                      </div>

                    </div>

                    <button
                      onClick={() => deleteContact(contact.id)}
                      className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-950/25 rounded-xl transition-all duration-200 shrink-0 self-end sm:self-auto border border-transparent hover:border-rose-500/20"
                      title="Remove Contact"
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Register Contact Form */}
        <div className="glass-card p-6">
          <h3 className="text-sm font-bold text-slate-200 mb-6 flex items-center gap-1.5 border-b border-slate-900 pb-3">
            <UserPlus className="w-4.5 h-4.5 text-brand-400" /> Register Trusted Person
          </h3>

          <form onSubmit={handleAddContact} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Full Name</label>
              <input
                type="text"
                required
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                className="glass-input text-xs py-2 px-3.5"
                placeholder="e.g. Marcus Aurelius"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Role</label>
                <select
                  value={cRole}
                  onChange={(e) => setCRole(e.target.value as any)}
                  className="glass-input text-xs py-2 px-3.5"
                >
                  <option value="Emergency Contact">Emergency Contact</option>
                  <option value="Trusted Heir">Trusted Heir</option>
                  <option value="Executor">Executor</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Priority Level</label>
                <select
                  value={cPriorityLevel}
                  onChange={(e) => setCPriorityLevel(e.target.value as any)}
                  className="glass-input text-xs py-2 px-3.5"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Relationship</label>
              <select
                value={cRelationship}
                onChange={(e) => setCRelationship(e.target.value)}
                className="glass-input text-xs py-2 px-3.5"
              >
                <option value="Spouse">Spouse</option>
                <option value="Child (Adult)">Child (Adult)</option>
                <option value="Sibling">Sibling</option>
                <option value="Attorney">Attorney</option>
                <option value="Executor">Executor</option>
                <option value="Trusted Friend">Trusted Friend</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Phone Number</label>
              <input
                type="tel"
                value={cPhone}
                onChange={(e) => setCPhone(e.target.value)}
                className="glass-input text-xs py-2 px-3.5"
                placeholder="e.g. +1 (555) 019-2834"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
              <input
                type="email"
                required
                value={cEmail}
                onChange={(e) => setCEmail(e.target.value)}
                className="glass-input text-xs py-2 px-3.5"
                placeholder="e.g. marcus@philosophy.com"
              />
            </div>



            <button
              type="submit"
              className="w-full btn-primary py-2.5 text-xs font-semibold mt-4 shadow-lg shadow-brand-500/10"
            >
              Add Contact
            </button>
          </form>
        </div>

      </div>
    </div>
  );
};
