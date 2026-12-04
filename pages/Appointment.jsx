import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
const API_URL = import.meta.env.VITE_API_URL;

function getLocalToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isPastSlotToday(slotTime, selectedDate, todayStr) {
  if (selectedDate !== todayStr) return false;
  const [hours, minutes] = slotTime.split(":").map(Number);
  const now = new Date();
  return hours * 60 + minutes <= now.getHours() * 60 + now.getMinutes();
}

function Appointment({ setActiveSection, fetchAppointments, onBooked }) {
  const location = useLocation();
  const preselectedHospitalId = location.state?.hospitalId || "";
  const preselectedDoctorId = location.state?.doctorId || "";

  const [hospitals, setHospitals] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [slots, setSlots] = useState([]);
  const [doctorSchedule, setDoctorSchedule] = useState(null);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [reportFileName, setReportFileName] = useState("");
  const reportInputRef = useRef(null);
  const today = getLocalToday();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    hospitalId: preselectedHospitalId,
    doctorId: preselectedDoctorId,
    appointmentDate: "",
    appointmentTime: "",
    problem: "",
    reportImage: ""
  });

  useEffect(() => {

    const fetchHospitals = async () => {

      const storedPatient = localStorage.getItem("patient");
      const storedToken = localStorage.getItem("token");

      if (!storedPatient || !storedToken) {
        navigate("/login");
        return;
      }

      try {

        const requests = [axios.get(`${API_URL}/api/hospitals`)];
        if (preselectedHospitalId) {
          requests.push(
            axios.get(`${API_URL}/api/doctors/hospital/${preselectedHospitalId}`)
          );
        }

        const [hospitalsResponse, doctorsResponse] = await Promise.all(requests);

        setHospitals(hospitalsResponse.data);
        if (doctorsResponse) {
          setDoctors(doctorsResponse.data);
        }

      } catch (error) {

        console.log(error);
        setErrorMessage("Failed to load hospitals. Please try again.");

      }

    };

    fetchHospitals();

  }, [navigate, preselectedHospitalId]);

  useEffect(() => {
    if (!formData.doctorId || !formData.appointmentDate) {
      return;
    }

    let cancelled = false;

    const loadSlots = async () => {
      setLoadingSlots(true);
      try {
        const response = await axios.get(
          `${API_URL}/api/doctors/${formData.doctorId}/slots`,
          { params: { date: formData.appointmentDate } }
        );
        if (!cancelled) {
          setSlots(response.data.slots || []);
          setDoctorSchedule(response.data.doctor || null);
        }
      } catch (error) {
        console.log(error);
        if (!cancelled) {
          setSlots([]);
          setErrorMessage("Failed to load available time slots.");
        }
      } finally {
        if (!cancelled) {
          setLoadingSlots(false);
        }
      }
    };

    loadSlots();

    return () => {
      cancelled = true;
    };
  }, [formData.doctorId, formData.appointmentDate]);

  const handleHospitalChange = async (e) => {

    const hospitalId = e.target.value;

    setFormData({
      ...formData,
      hospitalId,
      doctorId: "",
      appointmentTime: ""
    });
    setSlots([]);
    setDoctorSchedule(null);
    setErrorMessage("");

    if (!hospitalId) {
      setDoctors([]);
      return;
    }

    setLoadingDoctors(true);
    try {

      const response = await axios.get(
        `${API_URL}/api/doctors/hospital/${hospitalId}`
      );

      setDoctors(response.data);

    } catch (error) {

      console.log(error);
      setDoctors([]);
      setErrorMessage("Failed to load doctors for the selected hospital.");

    } finally {
      setLoadingDoctors(false);
    }

  };

  const handleReportChange = (e) => {
    const file = e.target.files?.[0];
    setErrorMessage("");

    if (!file) {
      setFormData((prev) => ({ ...prev, reportImage: "" }));
      setReportFileName("");
      return;
    }

    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/webp",
      "image/gif"
    ];

    if (!allowedTypes.includes(file.type)) {
      setErrorMessage("Please upload a valid image file (PNG, JPG, WEBP, or GIF).");
      if (reportInputRef.current) reportInputRef.current.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setErrorMessage("Report image must be 2 MB or smaller.");
      if (reportInputRef.current) reportInputRef.current.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFormData((prev) => ({ ...prev, reportImage: reader.result }));
      setReportFileName(file.name);
    };
    reader.onerror = () => {
      setErrorMessage("Failed to read the selected report image.");
    };
    reader.readAsDataURL(file);
  };

  const clearReportImage = () => {
    setFormData((prev) => ({ ...prev, reportImage: "" }));
    setReportFileName("");
    if (reportInputRef.current) {
      reportInputRef.current.value = "";
    }
  };

//   const handleSubmit = async (e) => {

//     e.preventDefault();
    
//     if (!patient) {
//       alert("Please login first");
//       navigate("/login");
//       return;
//     }

//     try {
//       console.log("TOKEN =", token);

//       // await axios.post(
//       //   `${API_URL}/api/appointments/create`,
//       //   {
//       //     patientId: patient._id,
//       //     hospitalId: formData.hospitalId,
//       //     doctorId: formData.doctorId,
//       //     appointmentDate: formData.appointmentDate,
//       //     appointmentTime: formData.appointmentTime,
//       //     problem: formData.problem
//       //   },
//       //   {
//       //     headers: {
//       //       Authorization: `Bearer ${token}`
//       //     }
//       //   }
//       // );

//       // await fetchAppointments(
//       //   patient._id
//       // );

//       // alert("Appointment Booked Successfully");
      

//       // setFormData({
//       //   hospitalId: "",
//       //   doctorId: "",
//       //   appointmentDate: "",
//       //   appointmentTime: "",
//       //   problem: ""
//       // });

//       // setDoctors([]);
//       // setActiveSection("dashboard");

//       const response = await axios.post(
//   `${API_URL}/api/appointments/create`,
//   {
//     patientId: patient._id,
//     hospitalId: formData.hospitalId,
//     doctorId: formData.doctorId,
//     appointmentDate: formData.appointmentDate,
//     appointmentTime: formData.appointmentTime,
//     problem: formData.problem
//   },
//   {
//     headers: {
//       Authorization: `Bearer ${token}`
//     }
//   }
// );

// console.log("BOOKING RESPONSE:", response.data);
// console.log("BOOKING STATUS:", response.status);

// await fetchAppointments(patient._id);

// alert("Appointment Booked Successfully");

//     } catch (error) {

//       // console.log(error);

//       // alert("Failed to book appointment");

//       console.error("BOOKING ERROR:", error);
//   console.error("Response:", error.response?.data);
//   console.error("Status:", error.response?.status);

//   alert("Failed to book appointment");
//     }

//   };

const handleSubmit = async (e) => {
  e.preventDefault();
  setErrorMessage("");

  const currentToken = localStorage.getItem("token");
  const currentPatient = JSON.parse(localStorage.getItem("patient"));

  if (!currentPatient || !currentToken) {
    navigate("/login");
    return;
  }

  if (!formData.appointmentTime) {
    setErrorMessage("Please select an available time slot.");
    return;
  }

  setIsSubmitting(true);
  try {
    await axios.post(
      `${API_URL}/api/appointments/create`,
      {
        patientId: currentPatient._id,
        hospitalId: formData.hospitalId,
        doctorId: formData.doctorId,
        appointmentDate: formData.appointmentDate,
        appointmentTime: formData.appointmentTime,
        problem: formData.problem,
        reportImage: formData.reportImage
      },
      {
        headers: {
          Authorization: `Bearer ${currentToken}`
        }
      }
    );

    if (typeof fetchAppointments === "function") {
      await fetchAppointments(currentPatient._id);
    }

    setFormData({
      hospitalId: "",
      doctorId: "",
      appointmentDate: "",
      appointmentTime: "",
      problem: "",
      reportImage: ""
    });

    setReportFileName("");
    if (reportInputRef.current) {
      reportInputRef.current.value = "";
    }
    setDoctors([]);
    setSlots([]);
    setDoctorSchedule(null);

    if (typeof onBooked === "function") {
      onBooked("Appointment booked successfully!");
    }

    if (typeof setActiveSection === "function") {
      setActiveSection("dashboard");
    } else {
      navigate(`/patient/${currentPatient._id}/dashboard`, {
        state: { successMessage: "Appointment booked successfully!" }
      });
    }
  } catch (error) {
    console.error("BOOKING ERROR:", error);

    if (error.response?.status === 401) {
      setErrorMessage("Your session expired. Redirecting to login...");
      navigate("/login");
      return;
    }

    if (
      (error.response?.status === 409 || error.response?.status === 400) &&
      formData.doctorId &&
      formData.appointmentDate
    ) {
      setFormData((prev) => ({ ...prev, appointmentTime: "" }));
      axios
        .get(`${API_URL}/api/doctors/${formData.doctorId}/slots`, {
          params: { date: formData.appointmentDate }
        })
        .then((res) => setSlots(res.data.slots || []))
        .catch(() => {});
    }

    setErrorMessage(
      error.response?.data?.message || "Failed to book appointment. Please try again."
    );
  } finally {
    setIsSubmitting(false);
  }
};

  return (
    <div className="container mt-5">

      <div className="row justify-content-center">

        <div className="col-md-8">

          <div className="card shadow">

            <div className="card-header bg-primary text-white">
              <h3 className="mb-0">
                Book Appointment
              </h3>
            </div>

            <div className="card-body">

              {errorMessage && (
                <div className="alert alert-danger" role="alert">
                  {errorMessage}
                </div>
              )}

              <form onSubmit={handleSubmit}>

                {/* Hospital */}

                <div className="mb-3">

                  <label className="form-label">
                    Select Hospital
                  </label>

                  <select
                    className="form-select"
                    value={formData.hospitalId}
                    onChange={handleHospitalChange}
                    required
                  >

                    <option value="">
                      Select Hospital
                    </option>

                    {hospitals.map((hospital) => (

                      <option
                        key={hospital._id}
                        value={hospital._id}
                      >
                        {hospital.name}
                      </option>

                    ))}

                  </select>

                </div>

                {/* Doctor */}

                <div className="mb-3">

                  <label className="form-label">
                    Select Doctor
                  </label>

                  <select
                    className="form-select"
                    value={formData.doctorId}
                    disabled={!formData.hospitalId || loadingDoctors}
                    onChange={(e) => {
                      setFormData({
                        ...formData,
                        doctorId: e.target.value,
                        appointmentTime: ""
                      });
                      setSlots([]);
                      setDoctorSchedule(null);
                      setErrorMessage("");
                    }}
                    required
                  >

                    <option value="">
                      {loadingDoctors
                        ? "Loading doctors..."
                        : !formData.hospitalId
                        ? "Select a hospital first"
                        : "Select Doctor"}
                    </option>

                    {doctors.map((doctor) => (

                      <option
                        key={doctor._id}
                        value={doctor._id}
                      >
                        {doctor.name} - {doctor.specialization}
                      </option>

                    ))}

                  </select>

                  {formData.doctorId && (() => {
                    const selectedDoc = doctors.find((d) => d._id === formData.doctorId);
                    if (!selectedDoc) return null;
                    const start = selectedDoc.availableStartTime || "09:00";
                    const end = selectedDoc.availableEndTime || "17:00";
                    const hasBreak = selectedDoc.breakStartTime && selectedDoc.breakEndTime;
                    return (
                      <div className="form-text text-muted mt-1">
                        Available hours: {start} – {end}
                        {hasBreak
                          ? ` | Break (Unavailable): ${selectedDoc.breakStartTime} – ${selectedDoc.breakEndTime}`
                          : ""}
                        {` | Slot: ${selectedDoc.slotDuration || 30} mins`}
                      </div>
                    );
                  })()}

                </div>

                {/* Date */}

                <div className="mb-3">

                  <label className="form-label">
                    Appointment Date
                  </label>

                  <input
                    type="date"
                    className="form-control"
                    min={today}
                    value={formData.appointmentDate}
                    onChange={(e) => {
                      setFormData({
                        ...formData,
                        appointmentDate: e.target.value,
                        appointmentTime: ""
                      });
                      setErrorMessage("");
                    }}
                    required
                  />

                </div>

                {/* Time Slots */}

                <div className="mb-3">

                  <label className="form-label d-block">
                    Available Time Slots
                  </label>

                  {!formData.doctorId || !formData.appointmentDate ? (
                    <div className="border rounded p-3 text-muted bg-light">
                      Select a doctor and appointment date to view available time slots.
                    </div>
                  ) : loadingSlots ? (
                    <div className="border rounded p-3 text-center bg-light">
                      <span className="spinner-border spinner-border-sm me-2 text-primary" />
                      Loading available slots...
                    </div>
                  ) : doctorSchedule && doctorSchedule.isAvailable === false ? (
                    <div className="alert alert-warning mb-0">
                      This doctor is currently unavailable for appointments.
                    </div>
                  ) : slots.length === 0 ? (
                    <div className="alert alert-warning mb-0">
                      No time slots configured for this doctor.
                    </div>
                  ) : (
                    <>
                      <div className="d-flex flex-wrap gap-2">
                        {slots.map((slot) => {
                          const isPast = isPastSlotToday(
                            slot.time,
                            formData.appointmentDate,
                            today
                          );
                          const isDisabled = !slot.available || isPast;
                          const isSelected = formData.appointmentTime === slot.time;

                          let btnClass = "btn-outline-primary";
                          if (isSelected) {
                            btnClass = "btn-primary";
                          } else if (slot.status === "booked") {
                            btnClass = "btn-outline-secondary";
                          } else if (isDisabled) {
                            btnClass = "btn-light text-muted border";
                          }

                          return (
                            <button
                              key={slot.time}
                              type="button"
                              disabled={isDisabled}
                              className={`btn btn-sm ${btnClass}`}
                              onClick={() => {
                                setFormData({
                                  ...formData,
                                  appointmentTime: slot.time
                                });
                                setErrorMessage("");
                              }}
                            >
                              {slot.label}
                              {slot.status === "booked"
                                ? " (Booked)"
                                : slot.status === "unavailable"
                                ? " (Unavailable)"
                                : isPast
                                ? " (Passed)"
                                : ""}
                            </button>
                          );
                        })}
                      </div>

                      <div className="form-text mt-2">
                        {formData.appointmentTime
                          ? `Selected slot: ${
                              slots.find((s) => s.time === formData.appointmentTime)?.label ||
                              formData.appointmentTime
                            }`
                          : "Click an available blue slot above to choose your time."}
                      </div>
                    </>
                  )}

                </div>

                {/* Problem */}

                <div className="mb-3">

                  <label className="form-label">
                    Describe Your Problem
                  </label>

                  <textarea
                    className="form-control"
                    rows="4"
                    value={formData.problem}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        problem: e.target.value
                      })
                    }
                    required
                  />

                </div>

                {/* Medical Report Image */}

                <div className="mb-3">

                  <label className="form-label">
                    Upload Medical Report Image (Optional, Max 2 MB)
                  </label>

                  <input
                    ref={reportInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                    className="form-control"
                    onChange={handleReportChange}
                  />

                  {formData.reportImage && (
                    <div className="mt-2 p-2 border rounded bg-light d-flex align-items-center justify-content-between gap-3">
                      <div className="d-flex align-items-center gap-2">
                        <img
                          src={formData.reportImage}
                          alt="Report preview"
                          style={{
                            width: "64px",
                            height: "64px",
                            objectFit: "cover",
                            borderRadius: "6px"
                          }}
                        />
                        <span className="small text-muted">
                          {reportFileName || "Report attached"}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={clearReportImage}
                      >
                        Remove
                      </button>
                    </div>
                  )}

                </div>

                <button
                  type="submit"
                  className="btn btn-primary w-100"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Booking..." : "Book Appointment"}
                </button>

              </form>

            </div>

          </div>

        </div>

      </div>

    </div>
  );
}

export default Appointment;