import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import axios from "axios";
const API_URL = import.meta.env.VITE_API_URL;

function HospitalDashboard() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [hospital, setHospital] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [activeSection, setActiveSection] = useState("dashboard");
  const [patients, setPatients] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [statusBanner, setStatusBanner] = useState(null);
  const [isAddingDoctor, setIsAddingDoctor] = useState(false);
  const [isSavingPrescription, setIsSavingPrescription] = useState(false);
  const [updatingAppointmentId, setUpdatingAppointmentId] = useState(null);

  const [selectedAppointment, setSelectedAppointment] = useState(null);

  const [medicines, setMedicines] = useState([
    { medicineName: "", dosage: "", duration: "" }
  ]);
  const [notes, setNotes] = useState("");

  const [showDoctorForm, setShowDoctorForm] =
  useState(false);

  const [doctorData, setDoctorData] =
  useState({

    name: "",
    specialization: "",
    experience: "",
    image: "",
    availableStartTime: "09:00",
    availableEndTime: "17:00",
    breakStartTime: "",
    breakEndTime: "",
    slotDuration: 30

  });
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);
  const [selectedReportAppointment, setSelectedReportAppointment] = useState(null);

  const handleDoctorChange = (e) => {

    setDoctorData({

      ...doctorData,

      [e.target.name]: e.target.value

    });

  };

  const addDoctor = async (e) => {
    e.preventDefault();
    setStatusBanner(null);

    if (
      !doctorData.name.trim() ||
      !doctorData.specialization.trim() ||
      !doctorData.experience.trim() ||
      !doctorData.image.trim()
    ) {
      setStatusBanner({
        type: "danger",
        text: "Please fill in all doctor details."
      });
      return;
    }

    if (doctorData.availableStartTime >= doctorData.availableEndTime) {
      setStatusBanner({
        type: "danger",
        text: "Available Start Time must be earlier than End Time."
      });
      return;
    }

    if (
      (doctorData.breakStartTime && !doctorData.breakEndTime) ||
      (!doctorData.breakStartTime && doctorData.breakEndTime) ||
      (doctorData.breakStartTime &&
        doctorData.breakEndTime &&
        doctorData.breakStartTime >= doctorData.breakEndTime)
    ) {
      setStatusBanner({
        type: "danger",
        text: "Please provide a valid Break Start and End Time (or leave both blank)."
      });
      return;
    }

    setIsAddingDoctor(true);
    try {

      await axios.post(

        `${API_URL}/api/doctors/create`,

        {

          name: doctorData.name.trim(),
          specialization: doctorData.specialization.trim(),
          experience: doctorData.experience.trim(),
          image: doctorData.image.trim(),
          availableStartTime: doctorData.availableStartTime,
          availableEndTime: doctorData.availableEndTime,
          breakStartTime: doctorData.breakStartTime,
          breakEndTime: doctorData.breakEndTime,
          slotDuration: Number(doctorData.slotDuration) || 30,
          hospitalId: hospital._id

        }

      );

      setStatusBanner({
        type: "success",
        text: "Doctor added successfully."
      });

      setDoctorData({
        name: "",
        specialization: "",
        experience: "",
        image: "",
        availableStartTime: "09:00",
        availableEndTime: "17:00",
        breakStartTime: "",
        breakEndTime: "",
        slotDuration: 30
      });
      setShowDoctorForm(false);

      fetchDoctors();

    } catch (error) {

      console.log(error);
      setStatusBanner({
        type: "danger",
        text: error.response?.data?.message || "Failed to add doctor."
      });

    } finally {
      setIsAddingDoctor(false);
    }

  };

  const fetchAppointments = async () => {

      try {

        const response = await axios.get(
          `${API_URL}/api/appointments/hospital/${id}`
        );

        setAppointments(response.data);

      } catch (error) {

        console.log(error);

      }

    };

    const fetchPatients = async () => {

        try {

          const response = await axios.get(
            `${API_URL}/api/appointments/hospital/${id}/patients`
          );

          setPatients(response.data);

        } catch (error) {

          console.log(error);

        }

    };

    const updateStatus = async (appointmentId, status) => {
  setStatusBanner(null);
  setUpdatingAppointmentId(appointmentId);
  try {

    const response = await axios.put(
      `${API_URL}/api/appointments/${appointmentId}/status`,
      { status }
    );

    // Update the appointment immediately in the UI
    setAppointments((prevAppointments) =>
      prevAppointments.map((appointment) =>
        appointment._id === appointmentId
          ? {
              ...appointment,
              status: status
            }
          : appointment
      )
    );

    console.log("Status updated:", response.data);
    fetchPatients();
    setStatusBanner({
      type: "success",
      text: `Appointment ${status.toLowerCase()} successfully.`
    });

  } catch (error) {

    console.error(
      "Status update error:",
      error.response?.data || error.message
    );

    setStatusBanner({
      type: "danger",
      text: "Failed to update appointment status."
    });

  } finally {
    setUpdatingAppointmentId(null);
  }
};

    const handleMedicineChange = (index, field, value) => {
      setMedicines((prev) =>
        prev.map((med, i) =>
          i === index ? { ...med, [field]: value } : med
        )
      );
    };

    const addMedicineRow = () => {
      setMedicines((prev) => [
        ...prev,
        { medicineName: "", dosage: "", duration: "" }
      ]);
    };

    const removeMedicineRow = (index) => {
      setMedicines((prev) => prev.filter((_, i) => i !== index));
    };

    const savePrescription = async () => {

      if (!selectedAppointment) {
        setStatusBanner({ type: "danger", text: "No appointment selected." });
        return;
      }

      const cleanedMedicines = medicines.map((med) => ({
        medicineName: med.medicineName.trim(),
        dosage: med.dosage.trim(),
        duration: med.duration.trim()
      }));

      const hasEmptyField = cleanedMedicines.some(
        (med) => !med.medicineName || !med.dosage || !med.duration
      );

      if (cleanedMedicines.length === 0 || hasEmptyField) {
        setStatusBanner({
          type: "danger",
          text: "Please fill in Medicine Name, Dosage, and Duration for all medicines."
        });
        return;
      }

      setStatusBanner(null);
      setIsSavingPrescription(true);
      try {

        await axios.post(
          `${API_URL}/api/prescriptions/create`,
          {

            patientId:
            selectedAppointment.patientId._id,

            doctorId:
            selectedAppointment.doctorId._id,

            hospitalId:
            selectedAppointment.hospitalId,

            appointmentId:
            selectedAppointment._id,

            medicines: cleanedMedicines,

            notes

          }
        );

        await axios.put(
          `${API_URL}/api/appointments/${selectedAppointment._id}/prescription`
        );

        setStatusBanner({
          type: "success",
          text: "Prescription saved successfully."
        });

        setMedicines([{ medicineName: "", dosage: "", duration: "" }]);
        setNotes("");
        setSelectedAppointment(null);

        fetchAppointments();

        setActiveSection(
          "dashboard"
        );

      } catch(error) {

        console.log(error);
        setStatusBanner({
          type: "danger",
          text: error.response?.data?.message || "Failed to save prescription."
        });

      } finally {
        setIsSavingPrescription(false);
      }

    };

    const fetchDoctors = async () => {

    const response =
    await axios.get(

      `${API_URL}/api/doctors/hospital/${hospital._id}?includeUnavailable=true`

    );

    setDoctors(
      response.data
    );

  };

  const toggleDoctorAvailability = async (doctor) => {
    setStatusBanner(null);
    try {
      await axios.put(`${API_URL}/api/doctors/${doctor._id}/schedule`, {
        isAvailable: doctor.isAvailable === false
      });
      await fetchDoctors();
      setStatusBanner({
        type: "success",
        text: `${doctor.name} marked as ${
          doctor.isAvailable === false ? "Available" : "Unavailable"
        }.`
      });
    } catch (error) {
      setStatusBanner({
        type: "danger",
        text: error.response?.data?.message || "Failed to update doctor availability."
      });
    }
  };

  const saveDoctorSchedule = async (e) => {
    e.preventDefault();
    if (!editingDoctor) return;

    if (editingDoctor.availableStartTime >= editingDoctor.availableEndTime) {
      setStatusBanner({
        type: "danger",
        text: "Available Start Time must be earlier than End Time."
      });
      return;
    }

    if (
      (editingDoctor.breakStartTime && !editingDoctor.breakEndTime) ||
      (!editingDoctor.breakStartTime && editingDoctor.breakEndTime) ||
      (editingDoctor.breakStartTime &&
        editingDoctor.breakEndTime &&
        editingDoctor.breakStartTime >= editingDoctor.breakEndTime)
    ) {
      setStatusBanner({
        type: "danger",
        text: "Please provide a valid Break Start and End Time (or leave both blank)."
      });
      return;
    }

    setIsSavingSchedule(true);
    setStatusBanner(null);
    try {
      await axios.put(`${API_URL}/api/doctors/${editingDoctor._id}/schedule`, {
        isAvailable: editingDoctor.isAvailable,
        availableStartTime: editingDoctor.availableStartTime,
        availableEndTime: editingDoctor.availableEndTime,
        breakStartTime: editingDoctor.breakStartTime,
        breakEndTime: editingDoctor.breakEndTime,
        slotDuration: Number(editingDoctor.slotDuration) || 30
      });
      await fetchDoctors();
      setEditingDoctor(null);
      setStatusBanner({
        type: "success",
        text: "Doctor schedule updated successfully."
      });
    } catch (error) {
      setStatusBanner({
        type: "danger",
        text: error.response?.data?.message || "Failed to update schedule."
      });
    } finally {
      setIsSavingSchedule(false);
    }
  };

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [
          appointmentsResponse,
          patientsResponse,
          hospitalResponse,
          doctorResponse
        ] = await Promise.all([
          axios.get(`${API_URL}/api/appointments/hospital/${id}`),
          axios.get(`${API_URL}/api/appointments/hospital/${id}/patients`),
          axios.get(`${API_URL}/api/hospitals/${id}`),
          axios.get(`${API_URL}/api/doctors/hospital/${id}?includeUnavailable=true`)
        ]);

        setAppointments(appointmentsResponse.data);
        setPatients(patientsResponse.data);
        setHospital(hospitalResponse.data);
        setDoctors(doctorResponse.data);
      } catch (error) {
        console.log(error);
      }
    };

    loadDashboard();
  }, [id]);

  if (!hospital) {
    return (
      <div className="container mt-5 text-center">
        <h2>Loading...</h2>
      </div>
    );
  }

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
              col-12 col-md-3 col-lg-2
              bg-dark text-white p-3
              ${sidebarOpen ? "d-block" : "d-none"}
              d-md-block
            `}
            style={{
              minHeight: "100vh"
            }}
          >
          <h4 className="mb-4">Hospital Panel</h4>

          <div className="d-grid gap-2">
            <button
              className={`btn ${
                activeSection === "dashboard"
                  ? "btn-success"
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
              className={`btn ${
                activeSection === "doctors"
                  ? "btn-success"
                  : "btn-outline-light"
              }`}
              onClick={() => {
                setActiveSection("doctors");
                setSidebarOpen(false);
              }}
            >
              Doctors
            </button>

            <button
              className={`btn ${
                activeSection === "patients"
                  ? "btn-success"
                  : "btn-outline-light"
              }`}
              onClick={() => {
                setActiveSection("patients");
                setSidebarOpen(false);
              }}
            >
              Patients
            </button>

            <button
            className="btn btn-danger mt-3"
              onClick={() => {
                localStorage.removeItem("hospital");
                navigate("/");
              }}>
              Logout
            </button>

            </div>
          
        </div>

        {/* Main Content */}
          <div className="col-12 col-md-9 col-lg-10 p-3">
          {statusBanner && (
            <div
              className={`alert alert-${statusBanner.type} alert-dismissible fade show`}
              role="alert"
            >
              {statusBanner.text}
              <button
                type="button"
                className="btn-close"
                aria-label="Close"
                onClick={() => setStatusBanner(null)}
              />
            </div>
          )}
          {activeSection === "dashboard" && (
          <>
          {/* Header */}
          <div className="card shadow-sm mb-4">
            <div className="card-body">
              <h2>{hospital.name}</h2>
              <p className="text-muted">
                {hospital.location}, {hospital.city}, {hospital.state}
              </p>
            </div>
          </div>

          {/* Statistics */}
          <div className="row mb-4">

            <div className="col-12 col-md-4 mb-3">
              <div className="card shadow border-0">
                <div className="card-body text-center">
                  <h6>Total Doctors</h6>
                  <h2>{doctors.length}</h2>
                </div>
              </div>
            </div>

            <div className="col-12 col-md-4 mb-3">
              <div className="card shadow border-0">
                <div className="card-body text-center">
                  <h6>Total Beds</h6>
                  <h2>{hospital.totalBeds}</h2>
                </div>
              </div>
            </div>

            <div className="col-12 col-md-4 mb-3">
              <div className="card shadow border-0">
                <div className="card-body text-center">
                  <h6>Emergency Beds</h6>
                  <h2>{hospital.emergencyBeds}</h2>
                </div>
              </div>
            </div>

          </div>

          {/* Hospital Details */}
          <div className="card shadow mb-4">
            <div className="card-header text-white bg-success">
              <h5>Hospital Information</h5>
            </div>

            <div className="card-body">

              <div className="row">

                <div className="col-md-4">
                  <p>
                    <strong>State:</strong> {hospital.state}
                  </p>
                </div>

                <div className="col-md-4">
                  <p>
                    <strong>City:</strong> {hospital.city}
                  </p>
                </div>

                <div className="col-md-4">
                  <p>
                    <strong>Location:</strong> {hospital.location}
                  </p>
                </div>

              </div>

            </div>
          </div>

          {/* Doctors Table */}
          <div className="card shadow">

            <div className="card-header d-flex justify-content-between bg-success text-white">
              <h5>Doctors</h5>
              <button
            className="btn btn-success"
            onClick={() =>
              setShowDoctorForm(true)
            }
          >
            Add Doctor
          </button>
            </div>

            <div className="card-body">

              <div className="table-responsive">
                <table className="table table-striped table-hover">

                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Specialization</th>
                    <th>Experience</th>
                    <th>Schedule</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>

                  {doctors.map((doctor) => (
                    <tr key={doctor._id}>
                      <td>{doctor.name}</td>

                      <td>{doctor.specialization}</td>

                      <td>{doctor.experience}</td>

                      <td>
                        {doctor.availableStartTime || "09:00"} – {doctor.availableEndTime || "17:00"}
                        {doctor.breakStartTime && doctor.breakEndTime
                          ? ` (Break: ${doctor.breakStartTime}–${doctor.breakEndTime})`
                          : ""}
                      </td>

                      <td>
                        <span
                          className={
                            doctor.isAvailable === false
                              ? "badge bg-secondary"
                              : "badge bg-success"
                          }
                        >
                          {doctor.isAvailable === false ? "Unavailable" : "Available"}
                        </span>
                      </td>

                      <td className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-outline-primary btn-sm"
                          onClick={() =>
                            setEditingDoctor({
                              _id: doctor._id,
                              name: doctor.name,
                              isAvailable: doctor.isAvailable !== false,
                              availableStartTime: doctor.availableStartTime || "09:00",
                              availableEndTime: doctor.availableEndTime || "17:00",
                              breakStartTime: doctor.breakStartTime || "",
                              breakEndTime: doctor.breakEndTime || "",
                              slotDuration: doctor.slotDuration || 30
                            })
                          }
                        >
                          Schedule
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm"
                          onClick={() => toggleDoctorAvailability(doctor)}
                        >
                          {doctor.isAvailable === false ? "Mark Available" : "Mark Unavailable"}
                        </button>
                      </td>

                    </tr>
                  ))}

                </tbody>

              </table>
              </div>

            </div>

          </div>

          {showDoctorForm && (

                  <div className="card shadow mt-3">

                    <div className="card-header bg-success text-white">

                      <h5>Add Doctor</h5>

                    </div>

                    <div className="card-body">

                      <form onSubmit={addDoctor}>

                        <div className="row">

                          <div className="col-md-6 mb-3">

                            <label>Name</label>

                            <input
                              type="text"
                              name="name"
                              className="form-control"
                              value={doctorData.name}
                              onChange={handleDoctorChange}
                              required
                            />

                          </div>

                          <div className="col-md-6 mb-3">

                            <label>Specialization</label>

                            <input
                              type="text"
                              name="specialization"
                              className="form-control"
                              value={doctorData.specialization}
                              onChange={handleDoctorChange}
                              required
                            />

                          </div>

                        </div>

                        <div className="row">

                          <div className="col-md-6 mb-3">

                            <label>Experience</label>

                            <input
                              type="text"
                              name="experience"
                              className="form-control"
                              value={doctorData.experience}
                              onChange={handleDoctorChange}
                              required
                            />

                          </div>

                          <div className="col-md-6 mb-3">

                            <label>Image URL</label>

                            <input
                              type="text"
                              name="image"
                              className="form-control"
                              value={doctorData.image}
                              onChange={handleDoctorChange}
                              required
                            />

                          </div>

                        </div>

                        <div className="row">

                          <div className="col-md-3 mb-3">
                            <label>Available From</label>
                            <input
                              type="time"
                              name="availableStartTime"
                              className="form-control"
                              value={doctorData.availableStartTime}
                              onChange={handleDoctorChange}
                              required
                            />
                          </div>

                          <div className="col-md-3 mb-3">
                            <label>Available To</label>
                            <input
                              type="time"
                              name="availableEndTime"
                              className="form-control"
                              value={doctorData.availableEndTime}
                              onChange={handleDoctorChange}
                              required
                            />
                          </div>

                          <div className="col-md-2 mb-3">
                            <label>Break From</label>
                            <input
                              type="time"
                              name="breakStartTime"
                              className="form-control"
                              value={doctorData.breakStartTime}
                              onChange={handleDoctorChange}
                            />
                          </div>

                          <div className="col-md-2 mb-3">
                            <label>Break To</label>
                            <input
                              type="time"
                              name="breakEndTime"
                              className="form-control"
                              value={doctorData.breakEndTime}
                              onChange={handleDoctorChange}
                            />
                          </div>

                          <div className="col-md-2 mb-3">
                            <label>Slot (mins)</label>
                            <select
                              name="slotDuration"
                              className="form-select"
                              value={doctorData.slotDuration}
                              onChange={handleDoctorChange}
                            >
                              <option value={15}>15</option>
                              <option value={20}>20</option>
                              <option value={30}>30</option>
                              <option value={45}>45</option>
                              <option value={60}>60</option>
                            </select>
                          </div>

                        </div>

                        <button
                          type="submit"
                          className="btn btn-success me-2"
                          disabled={isAddingDoctor}
                        >
                          {isAddingDoctor ? "Saving..." : "Save Doctor"}
                        </button>

                        <button
                          type="button"
                          className="btn btn-secondary"
                          disabled={isAddingDoctor}
                          onClick={() =>
                            setShowDoctorForm(false)
                          }
                        >
                          Cancel
                        </button>

                      </form>

                    </div>

                  </div>

                  )}

          <div className="card shadow mt-4">

            <div className="card-header bg-success text-white">

              <h4>Appointment Requests</h4>

            </div>

            <div className="card-body">

              <div className="table-responsive">
                <table className="table table-bordered">

                <thead>

                  <tr>

                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Problem</th>
                    <th>Report</th>
                    <th>Status</th>
                    <th>Action</th>
                    <th>Prescription</th>

                  </tr>

                </thead>

                <tbody>

                

                  {appointments.map(
                    (appointment) => (

                    <tr key={appointment._id}>

                      <td>
                        {appointment.patientId?.name}
                      </td>

                      <td>
                        {appointment.doctorId?.name}
                      </td>

                      <td>
                        {appointment.appointmentDate}
                      </td>

                      <td>
                        {appointment.appointmentTime}
                      </td>

                      <td>
                        {appointment.problem}
                      </td>

                      <td>
                        {appointment.reportImage ? (
                          <button
                            type="button"
                            className="btn btn-outline-info btn-sm"
                            onClick={() => setSelectedReportAppointment(appointment)}
                          >
                            View Report
                          </button>
                        ) : (
                          <span className="text-muted small">No Report</span>
                        )}
                      </td>

                      <td>

                        <span
                          className={
                            appointment.status === "Approved"
                            ? "badge bg-success"
                            : appointment.status === "Rejected"
                            ? "badge bg-danger"
                            : "badge bg-warning"
                          }
                        >
                          {appointment.status}
                        </span>

                      </td>

                      <td>

                        {appointment.status ===
                          "Pending" && (

                          <>

                            <button
                              className="btn btn-success btn-sm me-2"
                              disabled={updatingAppointmentId === appointment._id}
                              onClick={() =>
                                updateStatus(
                                  appointment._id,
                                  "Approved"
                                )
                              }
                            >
                              Approve
                            </button>

                            <button
                              className="btn btn-danger btn-sm"
                              disabled={updatingAppointmentId === appointment._id}
                              onClick={() =>
                                updateStatus(
                                  appointment._id,
                                  "Rejected"
                                )
                              }
                            >
                              Reject
                            </button>

                          </>

                        )}

                      </td>
                      <td>

                        {appointment.status === "Approved" &&
                        !appointment.prescriptionAdded && (

                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setSelectedAppointment(
                                appointment
                              );
                              setMedicines([
                                { medicineName: "", dosage: "", duration: "" }
                              ]);
                              setNotes("");

                              setActiveSection(
                                "prescription"
                              );
                            }}
                          >
                            Prescribe
                          </button>

                        )}

                        {appointment.prescriptionAdded && (

                          <span className="badge bg-success">
                            Prescription Added
                          </span>

                        )}

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>
              </div>

            </div>

          </div>
        </>
        )}


        {activeSection === "prescription" && (

          <div className="card shadow">

            <div className="card-header bg-success text-white">

              <h4>Create Prescription</h4>

            </div>

            <div className="card-body">

              <h5>
                Patient:
                {selectedAppointment?.patientId?.name}
              </h5>

              <h5 className="mb-3">
                Doctor: {selectedAppointment?.doctorId?.name}
              </h5>

              <div className="d-flex justify-content-between align-items-center mb-2">
                <h6 className="mb-0">Medicines</h6>
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm"
                  onClick={addMedicineRow}
                >
                  + Add Medicine
                </button>
              </div>

              {medicines.map((medicine, index) => (
                <div key={index} className="border rounded p-3 mb-2 bg-light">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <strong>Medicine #{index + 1}</strong>
                    {medicines.length > 1 && (
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => removeMedicineRow(index)}
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="row g-2">
                    <div className="col-md-4">
                      <input
                        className="form-control"
                        placeholder="Medicine Name"
                        value={medicine.medicineName}
                        onChange={(e) =>
                          handleMedicineChange(index, "medicineName", e.target.value)
                        }
                      />
                    </div>

                    <div className="col-md-4">
                      <input
                        className="form-control"
                        placeholder="Dosage (e.g. 1-0-1)"
                        value={medicine.dosage}
                        onChange={(e) =>
                          handleMedicineChange(index, "dosage", e.target.value)
                        }
                      />
                    </div>

                    <div className="col-md-4">
                      <input
                        className="form-control"
                        placeholder="Duration (e.g. 5 days)"
                        value={medicine.duration}
                        onChange={(e) =>
                          handleMedicineChange(index, "duration", e.target.value)
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}

              <textarea
                className="form-control mt-3 mb-3"
                placeholder="Notes"
                value={notes}
                onChange={(e)=>
                  setNotes(
                    e.target.value
                  )
                }
              />

              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-success"
                  disabled={isSavingPrescription}
                  onClick={savePrescription}
                >
                  {isSavingPrescription ? "Saving..." : "Save Prescription"}
                </button>

                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={isSavingPrescription}
                  onClick={() => {
                    setSelectedAppointment(null);
                    setMedicines([{ medicineName: "", dosage: "", duration: "" }]);
                    setNotes("");
                    setActiveSection("dashboard");
                  }}
                >
                  Cancel
                </button>
              </div>

            </div>

          </div>

          )}  
        
        {activeSection === "doctors" && (

          <div className="card shadow">

            <div className="card-header text-white bg-success">
              <h4>Hospital Doctors</h4>
            </div>

            <div className="card-body">

              <table className="table table-striped">

                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Specialization</th>
                    <th>Experience</th>
                    <th>Schedule</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>

                  {doctors.map((doctor) => (

                    <tr key={doctor._id}>

                      <td>{doctor.name}</td>

                      <td>{doctor.specialization}</td>

                      <td>{doctor.experience}</td>

                      <td>
                        {doctor.availableStartTime || "09:00"} – {doctor.availableEndTime || "17:00"}
                        {doctor.breakStartTime && doctor.breakEndTime
                          ? ` (Break: ${doctor.breakStartTime}–${doctor.breakEndTime})`
                          : ""}
                      </td>

                      <td>
                        <span
                          className={
                            doctor.isAvailable === false
                              ? "badge bg-secondary"
                              : "badge bg-success"
                          }
                        >
                          {doctor.isAvailable === false ? "Unavailable" : "Available"}
                        </span>
                      </td>

                      <td className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-outline-primary btn-sm"
                          onClick={() =>
                            setEditingDoctor({
                              _id: doctor._id,
                              name: doctor.name,
                              isAvailable: doctor.isAvailable !== false,
                              availableStartTime: doctor.availableStartTime || "09:00",
                              availableEndTime: doctor.availableEndTime || "17:00",
                              breakStartTime: doctor.breakStartTime || "",
                              breakEndTime: doctor.breakEndTime || "",
                              slotDuration: doctor.slotDuration || 30
                            })
                          }
                        >
                          Schedule
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm"
                          onClick={() => toggleDoctorAvailability(doctor)}
                        >
                          {doctor.isAvailable === false ? "Mark Available" : "Mark Unavailable"}
                        </button>
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          </div>

          )}

          {activeSection === "patients" && (

          <div className="card shadow">

            <div className="card-header text-white bg-success">
              <h4>Patients</h4>
            </div>

            <div className="card-body">

              <table className="table table-bordered">

                <thead>

                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>State</th>
                    <th>Doctor</th>
                  </tr>

                </thead>

                <tbody>

                  {patients.map((appointment) => (

                    <tr key={appointment._id}>

                      <td>{appointment.patientId?.name}</td>

                      <td>{appointment.patientId?.email}</td>

                      <td>{appointment.patientId?.phone}</td>

                      <td>{appointment.patientId?.state}</td>

                      <td>{appointment.doctorId?.name}</td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          </div>

          )}

        </div>

        {editingDoctor && (
          <div
            className="modal d-block"
            tabIndex="-1"
            role="dialog"
            style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
            onClick={() => setEditingDoctor(null)}
          >
            <div
              className="modal-dialog modal-dialog-centered"
              role="document"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-content">
                <div className="modal-header bg-success text-white">
                  <h5 className="modal-title">
                    Edit Schedule — {editingDoctor.name}
                  </h5>
                  <button
                    type="button"
                    className="btn-close btn-close-white"
                    aria-label="Close"
                    onClick={() => setEditingDoctor(null)}
                  />
                </div>
                <form onSubmit={saveDoctorSchedule}>
                  <div className="modal-body">
                    <div className="form-check form-switch mb-3">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="doctorAvailabilitySwitch"
                        checked={editingDoctor.isAvailable}
                        onChange={(e) =>
                          setEditingDoctor({
                            ...editingDoctor,
                            isAvailable: e.target.checked
                          })
                        }
                      />
                      <label className="form-check-label" htmlFor="doctorAvailabilitySwitch">
                        Available for Appointments
                      </label>
                    </div>

                    <div className="row g-2 mb-3">
                      <div className="col-6">
                        <label className="form-label">Available From</label>
                        <input
                          type="time"
                          className="form-control"
                          value={editingDoctor.availableStartTime}
                          onChange={(e) =>
                            setEditingDoctor({
                              ...editingDoctor,
                              availableStartTime: e.target.value
                            })
                          }
                          required
                        />
                      </div>
                      <div className="col-6">
                        <label className="form-label">Available To</label>
                        <input
                          type="time"
                          className="form-control"
                          value={editingDoctor.availableEndTime}
                          onChange={(e) =>
                            setEditingDoctor({
                              ...editingDoctor,
                              availableEndTime: e.target.value
                            })
                          }
                          required
                        />
                      </div>
                    </div>

                    <div className="row g-2 mb-3">
                      <div className="col-6">
                        <label className="form-label">Break From (Optional)</label>
                        <input
                          type="time"
                          className="form-control"
                          value={editingDoctor.breakStartTime}
                          onChange={(e) =>
                            setEditingDoctor({
                              ...editingDoctor,
                              breakStartTime: e.target.value
                            })
                          }
                        />
                      </div>
                      <div className="col-6">
                        <label className="form-label">Break To (Optional)</label>
                        <input
                          type="time"
                          className="form-control"
                          value={editingDoctor.breakEndTime}
                          onChange={(e) =>
                            setEditingDoctor({
                              ...editingDoctor,
                              breakEndTime: e.target.value
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className="mb-2">
                      <label className="form-label">Slot Duration (minutes)</label>
                      <select
                        className="form-select"
                        value={editingDoctor.slotDuration}
                        onChange={(e) =>
                          setEditingDoctor({
                            ...editingDoctor,
                            slotDuration: Number(e.target.value)
                          })
                        }
                      >
                        <option value={15}>15 minutes</option>
                        <option value={20}>20 minutes</option>
                        <option value={30}>30 minutes</option>
                        <option value={45}>45 minutes</option>
                        <option value={60}>60 minutes</option>
                      </select>
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button
                      type="submit"
                      className="btn btn-success"
                      disabled={isSavingSchedule}
                    >
                      {isSavingSchedule ? "Saving..." : "Save Schedule"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={isSavingSchedule}
                      onClick={() => setEditingDoctor(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {selectedReportAppointment && (
          <div
            className="modal d-block"
            tabIndex="-1"
            role="dialog"
            style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
            onClick={() => setSelectedReportAppointment(null)}
          >
            <div
              className="modal-dialog modal-lg modal-dialog-centered"
              role="document"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-content">
                <div className="modal-header bg-success text-white">
                  <h5 className="modal-title">
                    Patient Report — {selectedReportAppointment.patientId?.name || "Patient"}
                  </h5>
                  <button
                    type="button"
                    className="btn-close btn-close-white"
                    aria-label="Close"
                    onClick={() => setSelectedReportAppointment(null)}
                  />
                </div>
                <div className="modal-body">
                  <div className="row mb-3">
                    <div className="col-md-6">
                      <p className="mb-1">
                        <strong>Doctor:</strong>{" "}
                        {selectedReportAppointment.doctorId?.name || "N/A"}
                      </p>
                      <p className="mb-1">
                        <strong>Date & Time:</strong>{" "}
                        {selectedReportAppointment.appointmentDate} at{" "}
                        {selectedReportAppointment.appointmentTime}
                      </p>
                    </div>
                    <div className="col-md-6">
                      <p className="mb-1">
                        <strong>Problem:</strong> {selectedReportAppointment.problem}
                      </p>
                    </div>
                  </div>
                  <div className="text-center border rounded p-2 bg-light">
                    <img
                      src={selectedReportAppointment.reportImage}
                      alt="Patient medical report"
                      className="img-fluid rounded"
                      style={{ maxHeight: "70vh" }}
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <a
                    href={selectedReportAppointment.reportImage}
                    download={`report-${selectedReportAppointment._id}.png`}
                    className="btn btn-primary"
                  >
                    Download Image
                  </a>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setSelectedReportAppointment(null)}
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

    
  );
}

export default HospitalDashboard;