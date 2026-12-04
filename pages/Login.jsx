import { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
const API_URL = import.meta.env.VITE_API_URL;

function PatientLogin() {

  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleChange = (e) => {

    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });

  };

  const handleSubmit = async (e) => {

    e.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {

      const response = await axios.post(
        `${API_URL}/api/patients/login`,
        formData
      );

      localStorage.setItem(
        "token",
        response.data.token
      );

      localStorage.setItem(
        "patient",
        JSON.stringify(response.data.patient)
      );

      navigate(
        `/patient/${response.data.patient._id}/dashboard`
      );

    } catch (error) {

      setErrorMessage(
        error.response?.data?.message || "Login failed. Please check your credentials."
      );

    } finally {
      setIsSubmitting(false);
    }

  };

  return (
    <div className="container mt-5">

      <div className="row justify-content-center">

        <div className="col-md-5">

          <div className="card shadow">

            <div className="card-header bg-primary text-white text-center">
              <h3>
                <i
                className="bi bi-person-circle px-2"
                style={{ fontSize: "2rem" }}
              ></i>
                Patient Login</h3>
            </div>

            <div className="card-body">

              {errorMessage && (
                <div className="alert alert-danger" role="alert">
                  {errorMessage}
                </div>
              )}

              <form onSubmit={handleSubmit}>

                <div className="mb-3">
                  <label>Email</label>

                  <input
                    type="email"
                    className="form-control"
                    name="email"
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label>Password</label>

                  <input
                    type="password"
                    className="form-control"
                    name="password"
                    onChange={handleChange}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary w-100"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Logging in..." : "Login"}
                </button>

                <p className="mt-3 text-center">
                  Haven't registered yet?
                  <Link to="/signup" className="ms-2">
                    Register
                  </Link>
                </p>

              </form>

            </div>

          </div>

        </div>

      </div>

    </div>
  );
}

export default PatientLogin;