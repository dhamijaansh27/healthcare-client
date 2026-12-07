import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Appointment from "./Appointment.jsx";
import NearbyHospital from "./NearbyHospital.jsx";
import PatientChatbot from "../components/PatientChatbot.jsx";
const API_URL = import.meta.env.VITE_API_URL;

import axios from "axios";

function PatientDashboard() {
  const location = useLocation();
  const [patient, setPatient] = useState(() =>
    JSON.parse(localStorage.getItem("patient"))
  );
  const [appointments, setAppointments] = useState([]);
  const [activeSection, setActiveSection] = useState("dashboard");
  const [prescriptions, setPrescriptions] = useState([]);
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [statusMessage, setStatusMessage] = useState(() =>
    location.state?.successMessage
      ? { type: "success", text: location.state.successMessage }
      : null
  );
  const navigate = useNavigate();


  const [isEditing, setIsEditing] = useState(false);

  const [editForm, setEditForm] = useState(() => {
    const stored = JSON.parse(localStorage.getItem("patient"));
    return {
      name: stored?.name || "",
      email: stored?.email || "",
      phone: stored?.phone || "",
      age: stored?.age || "",
      gender: stored?.gender || "",
      state: stored?.state || "",
      address: stored?.address || ""
    };
  });

  const upcomingAppointments =
    appointments.filter(
      appointment =>
        appointment.status === "Approved"
    );

  const fetchAppointments = async (patientId) => {
    try {
      const currentToken = localStorage.getItem("token");
      const response = await axios.get(
        `${API_URL}/api/appointments/patient/${patientId}`,
        {
          headers: {
            Authorization: `Bearer ${currentToken}`
          }
        }
      );

      setAppointments(response.data);

    } catch (error) {
      console.error("FETCH APPOINTMENTS ERROR:", error);
    }
  };

  useEffect(() => {
    if (!patient?._id) {
      navigate("/login");
      return;
    }

    const loadDashboard = async () => {
      try {
        const currentToken = localStorage.getItem("token");
        const [appointmentsResponse, prescriptionsResponse] = await Promise.all([
          axios.get(`${API_URL}/api/appointments/patient/${patient._id}`, {
            headers: {
              Authorization: `Bearer ${currentToken}`
            }
          }),
          axios.get(`${API_URL}/api/prescriptions/patient/${patient._id}`)
        ]);

        setAppointments(appointmentsResponse.data);
        setPrescriptions(prescriptionsResponse.data);
      } catch (error) {
        console.error("LOAD DASHBOARD ERROR:", error);
      } finally {
        setIsLoadingDashboard(false);
      }
    };

    loadDashboard();
  }, [patient?._id, navigate]);

  if (!patient) {
    return (
      <div className="container mt-5 text-center">
        <h2>Loading...</h2>
      </div>
    );
  }

  const handleEditChange = (e) => {

    setEditForm({
      ...editForm,
      [e.target.name]: e.target.value
    });

  };

  const updateProfile = async () => {
    setIsUpdatingProfile(true);
    setStatusMessage(null);

    try {

      const response = await axios.put(
        `${API_URL}/api/patients/${patient._id}`,
        editForm
      );

      setPatient(response.data.patient);

      localStorage.setItem(
        "patient",
        JSON.stringify(response.data.patient)
      );

      setIsEditing(false);
      setStatusMessage({
        type: "success",
        text: "Profile updated successfully."
      });

    } catch (error) {

      console.log(error);
      setStatusMessage({
        type: "danger",
        text: error.response?.data?.message || "Failed to update profile."
      });

    } finally {
      setIsUpdatingProfile(false);
    }

  };

  const totalAppointments = appointments.length;
  const totalPrescription = prescriptions.length;

  const pendingAppointments = appointments.filter(
    appointment => appointment.status === "Pending"
  ).length;

  const approvedAppointments = appointments.filter(
    appointment => appointment.status === "Approved"
  ).length;


  return (
    <div className="container-fluid">
      <div className="row">

        <div className="d-md-none p-2 bg-dark">

          <button
            className="btn btn-light"
            onClick={() =>
              setSidebarOpen(!sidebarOpen)
            }
          >
            ☰ Menu
          </button>

        </div>
        {/* Sidebar */}
        <div
          className={`
            bg-dark text-white p-3
            ${sidebarOpen ? "d-block" : "d-none"}
            d-md-block
          `}
          style={{
            width: "250px",
            minHeight: "100vh"
          }}
        >

          <h3 className="mb-4">
            Patient Portal
          </h3>

          <div className="d-grid gap-2">

            <button
              className={`btn ${activeSection === "dashboard"
                ? "btn-primary"
                : "btn-outline-light"
                }`}
              onClick={() => {
                setActiveSection("dashboard");
                setSidebarOpen(false);
              }}
            >
              Dashboard
            </button>

            <button
              className={`btn ${activeSection === "appointments"
                ? "btn-primary"
                : "btn-outline-light"
                }`}
              onClick={() => {
                setActiveSection("appointments");
                setSidebarOpen(false);
              }}
            >
              Appointments
            </button>

            <button
              className={`btn ${activeSection === "profile"
                ? "btn-primary"
                : "btn-outline-light"
                }`}
              onClick={() => {
                setActiveSection("profile");
                setSidebarOpen(false);
              }}
            >
              Profile
            </button>

            <button
              className={`btn ${activeSection === "bookAppointment"
                ? "btn-primary"
                : "btn-outline-light"
                }`}
              onClick={() => {
                setActiveSection("bookAppointment");
                setSidebarOpen(false);
              }}
            >
              Book Appointment
            </button>

            <button
              className={`btn ${activeSection === "prescriptions"
                ? "btn-primary"
                : "btn-outline-light"
                }`}
              onClick={() => {
                setActiveSection("prescriptions");
                setSidebarOpen(false);
              }}
            >
              Prescriptions
            </button>

            <button
              className={`btn ${activeSection === "nearbyHospitals"
                ? "btn-primary"
                : "btn-outline-light"
                }`}
              onClick={() => {
                setActiveSection("nearbyHospitals");
                setSidebarOpen(false);
              }}
            >
              Hospitals
            </button>

            <button
              className={`btn ${activeSection === "chatbot"
                ? "btn-primary"
                : "btn-outline-light"
                }`}
              onClick={() => {
                setActiveSection("chatbot");
                setSidebarOpen(false);
              }}
            >
              <i className="bi bi-robot me-2" />
              AI Assistant
            </button>

            <button
              className="btn btn-danger mt-3"
              onClick={() => {
                localStorage.removeItem("patient");
                localStorage.removeItem("token");
                navigate("/");
              }}
            >
              Logout
            </button>

          </div>





        </div>

        {/* Main Content */}
        <div className="col p-3 p-md">
          {statusMessage && (
            <div
              className={`alert alert-${statusMessage.type} alert-dismissible fade show`}
              role="alert"
            >
              {statusMessage.text}
              <button
                type="button"
                className="btn-close"
                aria-label="Close"
                onClick={() => setStatusMessage(null)}
              />
            </div>
          )}

          {isLoadingDashboard && (
            <div className="text-center my-4">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          )}

          {activeSection === "dashboard" && (
            <>
              <div className="card shadow-sm mb-4">

                <div className="card-body">

                  <h2>
                    Welcome, {patient.name}
                  </h2>

                  <p className="text-muted">
                    Manage your healthcare services
                  </p>

                </div>

              </div>

              {/* Statistics */}
              <div className="row mb-4">

                <div className="col-md-3">

                  <div className="card shadow border-0">

                    <div className="card-body text-center">

                      <h6>Total Appointments</h6>

                      <h2>{totalAppointments}</h2>

                    </div>

                  </div>

                </div>

                <div className="col-md-3">

                  <div className="card shadow border-0">

                    <div className="card-body text-center">

                      <h6>Pending Appointments</h6>

                      <h2>{pendingAppointments}</h2>

                    </div>

                  </div>

                </div>

                <div className="col-md-3">

                  <div className="card shadow border-0">

                    <div className="card-body text-center">

                      <h6>Approved Appointments</h6>

                      <h2>{approvedAppointments}</h2>

                    </div>

                  </div>

                </div>

                <div className="col-md-3">

                  <div className="card shadow border-0">

                    <div className="card-body text-center">

                      <h6>Prescriptions</h6>

                      <h2>{totalPrescription}</h2>

                    </div>

                  </div>

                </div>

              </div>

              {/* Profile */}
              <div className="card shadow mb-4">

                <div className="card-header bg-primary text-white">

                  <h4>Patient Profile</h4>

                </div>

                <div className="card-body">

                  <div className="row">

                    <div className="col-md-6">
                      <p><strong>Name:</strong> {patient.name}</p>
                      <p><strong>Email:</strong> {patient.email}</p>
                      <p><strong>Phone:</strong> {patient.phone}</p>
                    </div>

                    <div className="col-md-6">
                      <p><strong>Age:</strong> {patient.age}</p>
                      <p><strong>Gender:</strong> {patient.gender}</p>
                      <p><strong>State:</strong> {patient.state}</p>
                    </div>

                  </div>

                  <p>
                    <strong>Address:</strong> {patient.address}
                  </p>

                </div>

              </div>

              {/* Upcoming Appointments */}
              <div className="card shadow mb-4">

                <div className="card-header bg-primary text-white">

                  <h4>Upcoming Appointments</h4>

                </div>

                <div className="card-body">

                  <div className="table-responsive">
                    <table className="table table-striped">

                      <thead>

                        <tr>
                          <th>Doctor</th>
                          <th>Hospital</th>
                          <th>Date</th>
                          <th>Time</th>
                          <th>Status</th>
                        </tr>

                      </thead>

                      <tbody>

                        {upcomingAppointments.length > 0 ? (

                          upcomingAppointments.map((appointment) => (

                            <tr key={appointment._id}>

                              <td>
                                {appointment.doctorId?.name}
                              </td>

                              <td>
                                {appointment.hospitalId?.name}
                              </td>

                              <td>
                                {appointment.appointmentDate}
                              </td>

                              <td>
                                {appointment.appointmentTime}
                              </td>

                              <td>

                                <span
                                  className={
                                    appointment.status === "Approved"
                                      ? "badge bg-success"
                                      : "badge bg-warning"
                                  }
                                >
                                  {appointment.status}
                                </span>

                              </td>

                            </tr>

                          ))

                        ) : (

                          <tr>

                            <td
                              colSpan="5"
                              className="text-center"
                            >
                              No Appointments Found
                            </td>

                          </tr>

                        )}

                      </tbody>

                    </table>
                  </div>

                </div>

              </div>
            </>
          )}


          {/* Profile  section */}

          {activeSection === "profile" && (

            <div className="card shadow">

              <div className="card-header bg-primary text-white">

                <h4>Patient Profile</h4>

              </div>

              <div className="card-body">

                {!isEditing ? (

                  <>

                    <p>
                      <strong>Name:</strong>
                      {patient.name}
                    </p>

                    <p>
                      <strong>Email:</strong>
                      {patient.email}
                    </p>

                    <p>
                      <strong>Phone:</strong>
                      {patient.phone}
                    </p>

                    <p>
                      <strong>Age:</strong>
                      {patient.age}
                    </p>

                    <p>
                      <strong>Gender:</strong>
                      {patient.gender}
                    </p>

                    <p>
                      <strong>State:</strong>
                      {patient.state}
                    </p>

                    <p>
                      <strong>Address:</strong>
                      {patient.address}
                    </p>

                    <button
                      className="btn btn-primary"
                      onClick={() =>
                        setIsEditing(true)
                      }
                    >
                      Edit Profile
                    </button>

                  </>

                ) : (

                  <>

                    <div className="row">

                      <div className="col-md-6 mb-3">

                        <label className="form-label">
                          Full Name
                        </label>

                        <input
                          type="text"
                          className="form-control"
                          name="name"
                          value={editForm.name}
                          onChange={handleEditChange}
                        />

                      </div>

                      <div className="col-md-6 mb-3">

                        <label className="form-label">
                          Email
                        </label>

                        <input
                          type="email"
                          className="form-control"
                          name="email"
                          value={editForm.email}
                          onChange={handleEditChange}
                        />

                      </div>

                    </div>

                    <div className="row">

                      <div className="col-md-6 mb-3">

                        <label className="form-label">
                          Phone Number
                        </label>

                        <input
                          type="text"
                          className="form-control"
                          name="phone"
                          value={editForm.phone}
                          onChange={handleEditChange}
                        />

                      </div>

                      <div className="col-md-6 mb-3">

                        <label className="form-label">
                          Age
                        </label>

                        <input
                          type="number"
                          className="form-control"
                          name="age"
                          value={editForm.age}
                          onChange={handleEditChange}
                        />

                      </div>

                    </div>

                    <div className="row">

                      <div className="col-md-6 mb-3">

                        <label className="form-label">
                          Gender
                        </label>

                        <select
                          className="form-select"
                          name="gender"
                          value={editForm.gender}
                          onChange={handleEditChange}
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>

                      </div>

                      <div className="col-md-6 mb-3">

                        <label className="form-label">
                          State
                        </label>

                        <input
                          type="text"
                          className="form-control"
                          name="state"
                          value={editForm.state}
                          onChange={handleEditChange}
                        />

                      </div>

                    </div>

                    <div className="mb-3">

                      <label className="form-label">
                        Address
                      </label>

                      <textarea
                        rows="3"
                        className="form-control"
                        name="address"
                        value={editForm.address}
                        onChange={handleEditChange}
                      />

                    </div>

                    <div className="d-flex gap-2">

                      <button
                        className="btn btn-primary"
                        disabled={isUpdatingProfile}
                        onClick={updateProfile}
                      >
                        {isUpdatingProfile ? "Saving..." : "Save Changes"}
                      </button>

                      <button
                        className="btn btn-secondary"
                        disabled={isUpdatingProfile}
                        onClick={() => setIsEditing(false)}
                      >
                        Cancel
                      </button>

                    </div>

                  </>

                )}

              </div>

            </div>

          )}

          {activeSection === "bookAppointment" && (


            <div className="card-body">

              <Appointment
                setActiveSection={setActiveSection}
                fetchAppointments={fetchAppointments}
                onBooked={(msg) =>
                  setStatusMessage({ type: "success", text: msg })
                }
              />

            </div>

          )}


          {activeSection === "nearbyHospitals" && (



            <div className="card-body">

              <NearbyHospital />

            </div>

          )}

          {activeSection === "chatbot" && (
            <PatientChatbot
              patient={patient}
              messages={chatMessages}
              setMessages={setChatMessages}
              mode="panel"
              onAppointmentBooked={() => {
                fetchAppointments(patient._id);
                setStatusMessage({
                  type: "success",
                  text: "Appointment booked via AI Assistant!"
                });
              }}
            />
          )}

          {activeSection === "appointments" && (

            <div className="card shadow">

              <div className="card-header bg-primary text-white">
                <h4>My Appointments</h4>
              </div>

              <div className="card-body">

                <table className="table table-striped">

                  <thead>
                    <tr>
                      <th>Doctor</th>
                      <th>Hospital</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>

                    {appointments.length > 0 ? (
                      appointments.map((appointment) => (

                        <tr key={appointment._id}>

                          <td>
                            {appointment.doctorId?.name}
                          </td>

                          <td>
                            {appointment.hospitalId?.name}
                          </td>

                          <td>
                            {appointment.appointmentDate}
                          </td>

                          <td>
                            {appointment.appointmentTime}
                          </td>

                          <td>
                            <span
                              className={
                                appointment.status === "Approved"
                                  ? "badge bg-success"
                                  : appointment.status === "Rejected"
                                    ? "badge bg-danger"
                                    : "badge bg-warning text-dark"
                              }
                            >
                              {appointment.status}
                            </span>
                          </td>

                        </tr>

                      ))
                    ) : (
                      <tr>
                        <td colSpan="5" className="text-center text-muted">
                          No appointments booked yet.
                        </td>
                      </tr>
                    )}

                  </tbody>

                </table>

              </div>

            </div>

          )}

          {activeSection === "prescriptions" && (

            <div className="card shadow">

              <div className="card-header bg-primary text-white">

                <h4>
                  My Prescriptions
                </h4>

              </div>

              <div className="card-body">

                <table className="table table-bordered">

                  <thead>

                    <tr>

                      <th>Doctor</th>
                      <th>Hospital</th>
                      <th>Date</th>
                      <th>Medicines</th>
                      <th>Actions</th>

                    </tr>

                  </thead>

                  <tbody>

                    {prescriptions.length > 0 ? (
                      prescriptions.map(
                        prescription => (

                          <tr
                            key={prescription._id}
                          >

                            <td>
                              {prescription.doctorId?.name}
                            </td>

                            <td>
                              {prescription.hospitalId?.name}
                            </td>

                            <td>

                              {
                                new Date(
                                  prescription.createdAt
                                ).toLocaleDateString()
                              }

                            </td>

                            <td>

                              {
                                prescription.medicines.length
                              } {prescription.medicines.length === 1 ? "Medicine" : "Medicines"}

                            </td>

                            <td className="d-flex gap-2">

                              <button
                                type="button"
                                className="btn btn-outline-primary btn-sm"
                                onClick={() => setSelectedPrescription(prescription)}
                              >
                                View
                              </button>

                              <a
                                href={`${API_URL}/api/prescriptions/download/${prescription._id}`}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-primary btn-sm"
                              >
                                Download PDF
                              </a>

                            </td>

                          </tr>

                        ))
                    ) : (
                      <tr>
                        <td colSpan="5" className="text-center text-muted">
                          No prescriptions available yet.
                        </td>
                      </tr>
                    )}

                  </tbody>

                </table>

              </div>

            </div>

          )}

          {selectedPrescription && (
            <div
              className="modal d-block"
              tabIndex="-1"
              role="dialog"
              style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
              onClick={() => setSelectedPrescription(null)}
            >
              <div
                className="modal-dialog modal-lg modal-dialog-centered"
                role="document"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="modal-content">
                  <div className="modal-header bg-primary text-white">
                    <h5 className="modal-title">Prescription Details</h5>
                    <button
                      type="button"
                      className="btn-close btn-close-white"
                      aria-label="Close"
                      onClick={() => setSelectedPrescription(null)}
                    />
                  </div>
                  <div className="modal-body">
                    <div className="row mb-3">
                      <div className="col-md-6">
                        <p className="mb-1">
                          <strong>Doctor:</strong> {selectedPrescription.doctorId?.name || "N/A"}
                        </p>
                        <p className="mb-1">
                          <strong>Specialization:</strong>{" "}
                          {selectedPrescription.doctorId?.specialization || "N/A"}
                        </p>
                      </div>
                      <div className="col-md-6">
                        <p className="mb-1">
                          <strong>Hospital:</strong>{" "}
                          {selectedPrescription.hospitalId?.name || "N/A"}
                        </p>
                        <p className="mb-1">
                          <strong>Date:</strong>{" "}
                          {new Date(selectedPrescription.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <h6>Medicines</h6>
                    <div className="table-responsive">
                      <table className="table table-sm table-bordered">
                        <thead className="table-light">
                          <tr>
                            <th>#</th>
                            <th>Medicine</th>
                            <th>Dosage</th>
                            <th>Duration</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedPrescription.medicines.map((med, idx) => (
                            <tr key={idx}>
                              <td>{idx + 1}</td>
                              <td>{med.medicineName}</td>
                              <td>{med.dosage}</td>
                              <td>{med.duration}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-3">
                      <h6>Doctor Notes</h6>
                      <p className="border rounded p-2 bg-light mb-0">
                        {selectedPrescription.notes || "No additional notes."}
                      </p>
                    </div>
                  </div>
                  <div className="modal-footer">
                    <a
                      href={`${API_URL}/api/prescriptions/download/${selectedPrescription._id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-primary"
                    >
                      Download PDF
                    </a>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setSelectedPrescription(null)}
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}

export default PatientDashboard;