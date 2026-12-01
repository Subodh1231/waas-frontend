import { useState, useEffect, useRef } from 'react';
import { useDialogBehavior } from '../hooks/useDialogBehavior';
import { Plus, Edit2, Trash2, UserCheck, UserX } from 'lucide-react';
import { listStaff, createStaff, updateStaff, deactivateStaff, type Staff, type CreateStaffRequest } from '../lib/api';
import ProviderServicesModal from './ProviderServicesModal';
import ProviderAvailabilityModal from './ProviderAvailabilityModal';

export default function StaffManagementTab() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Provider modals
  const [servicesModalProvider, setServicesModalProvider] = useState<Staff | null>(null);
  const [availabilityModalProvider, setAvailabilityModalProvider] = useState<Staff | null>(null);

  // Form state
  const [formData, setFormData] = useState<CreateStaffRequest>({
    name: '',
    role: 'DOCTOR',
    email: '',
    phone: '',
    qualifications: '',
    specialization: '',
    isActive: true,
  });

  useEffect(() => {
    loadStaff();
  }, []);

  const loadStaff = async () => {
    try {
      setLoading(true);
      const data = await listStaff();
      setStaff(data);
    } catch (err) {
      console.error('Failed to load staff:', err);
      setError('Failed to load staff members');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (editingStaff) {
        await updateStaff(editingStaff.id, formData);
        setSuccess('Staff member updated successfully');
      } else {
        await createStaff(formData);
        setSuccess('Staff member added successfully');
      }
      
      await loadStaff();
      handleCloseModal();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save staff member');
    }
  };

  const handleEdit = (staffMember: Staff) => {
    setEditingStaff(staffMember);
    setFormData({
      name: staffMember.name,
      role: staffMember.role,
      email: staffMember.email || '',
      phone: staffMember.phone || '',
      qualifications: staffMember.qualifications || '',
      specialization: staffMember.specialization || '',
      isActive: staffMember.isActive,
    });
    setShowAddModal(true);
  };

  const handleDeactivate = async (id: string) => {
    if (!confirm('Are you sure you want to deactivate this staff member?')) return;

    try {
      await deactivateStaff(id);
      setSuccess('Staff member deactivated');
      await loadStaff();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to deactivate staff member');
    }
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    setEditingStaff(null);
    setFormData({
      name: '',
      role: 'DOCTOR',
      email: '',
      phone: '',
      qualifications: '',
      specialization: '',
      isActive: true,
    });
  };

  const getRoleBadgeColor = (role: string) => {
    const colors: Record<string, string> = {
      DOCTOR: 'bg-blue-100 text-blue-800',
      NURSE: 'bg-green-100 text-green-800',
      THERAPIST: 'bg-purple-100 text-purple-800',
      RECEPTIONIST: 'bg-yellow-100 text-yellow-800',
      ADMIN: 'bg-red-100 text-red-800',
    };
    return colors[role] || 'bg-gray-100 text-gray-800';
  };

  const staffDialogRef = useRef<HTMLDivElement>(null);
  useDialogBehavior(showAddModal, staffDialogRef, handleCloseModal);

  return (
    <div className="bg-white shadow rounded-lg">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h3 className="text-lg font-medium text-gray-900">Team Members</h3>
          <p className="mt-1 text-sm text-gray-500">
            Manage your clinic's doctors, nurses, and staff members
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 sm:w-auto"
        >
          <Plus className="w-4 h-4" />
          Add Staff Member
        </button>
      </div>

      {/* Messages */}
      {error && (
        <div className="mx-4 mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 sm:mx-6">
          {error}
        </div>
      )}
      {success && (
        <div className="mx-4 mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800 sm:mx-6">
          {success}
        </div>
      )}

      {/* Staff List */}
      <div className="p-4 sm:p-6">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-500">Loading staff...</p>
          </div>
        ) : staff.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-lg">
            <p className="text-gray-500">No staff members added yet</p>
            <button
              onClick={() => setShowAddModal(true)}
              className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
            >
              Add your first staff member
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {staff.map((member) => (
              <div
                key={member.id}
                className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      <h4 className="text-base font-semibold text-gray-900 sm:text-lg">{member.name}</h4>
                      <span className={`px-2 py-1 text-xs font-medium rounded ${getRoleBadgeColor(member.role)}`}>
                        {member.role}
                      </span>
                      {member.isActive ? (
                        <span className="flex items-center gap-1 text-xs text-green-600">
                          <UserCheck className="w-3 h-3" />
                          Active
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs text-gray-400">
                          <UserX className="w-3 h-3" />
                          Inactive
                        </span>
                      )}
                    </div>
                    
                    {member.specialization && (
                      <p className="text-sm text-gray-600 mt-1">{member.specialization}</p>
                    )}
                    
                    {member.qualifications && (
                      <p className="text-sm text-gray-500 mt-1">{member.qualifications}</p>
                    )}
                    
                    <div className="mt-2 flex flex-col gap-1 text-sm text-gray-600 sm:flex-row sm:gap-4">
                      {member.email && <span className="break-all">📧 {member.email}</span>}
                      {member.phone && <span>📱 {member.phone}</span>}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                      <button
                        onClick={() => setServicesModalProvider(member)}
                        className="min-h-11 py-2 font-medium text-blue-600 hover:text-blue-700"
                      >
                        Manage Services
                      </button>
                      <span className="text-gray-300">•</span>
                      <button
                        onClick={() => setAvailabilityModalProvider(member)}
                        className="min-h-11 py-2 font-medium text-blue-600 hover:text-blue-700"
                      >
                        Set Availability
                      </button>
                    </div>
                  </div>
                  
                  <div className="flex self-end gap-2 sm:self-start">
                    <button
                      onClick={() => handleEdit(member)}
                      className="min-h-11 min-w-11 rounded p-3 text-gray-600 hover:bg-blue-50 hover:text-blue-600"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    {member.isActive && (
                      <button
                        onClick={() => handleDeactivate(member.id)}
                        className="min-h-11 min-w-11 rounded p-3 text-gray-600 hover:bg-red-50 hover:text-red-600"
                        title="Deactivate"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-0 sm:p-4">
          <div ref={staffDialogRef} role="dialog" aria-modal="true" aria-labelledby="staff-dialog-title" tabIndex={-1} className="h-dvh max-h-dvh w-full overflow-y-auto bg-white shadow-xl sm:h-auto sm:max-h-[90vh] sm:max-w-2xl sm:rounded-lg">
            <div className="flex items-center justify-between border-b px-4 py-4 sm:px-6">
              <h3 id="staff-dialog-title" className="text-lg font-semibold text-gray-900">
                {editingStaff ? 'Edit Staff Member' : 'Add New Staff Member'}
              </h3>
              <button type="button" onClick={handleCloseModal} aria-label="Close staff form" className="flex h-11 w-11 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600">
                <span aria-hidden="true">✕</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-4 sm:p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Role *
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="DOCTOR">Doctor</option>
                    <option value="NURSE">Nurse</option>
                    <option value="THERAPIST">Therapist</option>
                    <option value="RECEPTIONIST">Receptionist</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Specialization
                  </label>
                  <input
                    type="text"
                    value={formData.specialization}
                    onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                    placeholder="e.g., Cardiologist, General Physician"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Qualifications
                  </label>
                  <input
                    type="text"
                    value={formData.qualifications}
                    onChange={(e) => setFormData({ ...formData, qualifications: e.target.value })}
                    placeholder="e.g., MBBS, MD"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="rounded border-gray-300"
                    />
                    <span className="text-sm text-gray-700">Active (can accept appointments)</span>
                  </label>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="min-h-11 w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50 sm:w-auto"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-11 w-full rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 sm:w-auto"
                >
                  {editingStaff ? 'Update' : 'Add'} Staff Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* Provider Services Modal */}
      {servicesModalProvider && (
        <ProviderServicesModal
          isOpen={true}
          onClose={() => setServicesModalProvider(null)}
          providerId={servicesModalProvider.id}
          providerName={servicesModalProvider.name}
        />
      )}
      
      {/* Provider Availability Modal */}
      {availabilityModalProvider && (
        <ProviderAvailabilityModal
          isOpen={true}
          onClose={() => setAvailabilityModalProvider(null)}
          providerId={availabilityModalProvider.id}
          providerName={availabilityModalProvider.name}
        />
      )}
    </div>
  );
}
