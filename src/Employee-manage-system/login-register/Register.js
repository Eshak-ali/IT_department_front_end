import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import "../CSS/register.css";
import { Link, useNavigate } from "react-router-dom";
import { Employee } from "./context";
import userIcon from "../images/user.png";
import axios from "axios";

/* -------------------------
   Validation helpers
   ------------------------- */
const validators = {
  name: (v) => (v ? "" : "Name is required."),
  age: (v) => {
    if (!v) return "Age is required.";
    if (!/^\d+$/.test(String(v))) return "Age must be a number.";
    const n = Number(v);
    if (n <= 0 || n > 120) return "Enter a valid age.";
    return "";
  },
  email: (v) => {
    if (!v) return "Email is required.";
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
    return re.test(v) ? "" : "Enter a valid email address.";
  },
  phone: (v) => {
    if (!v) return "Phone is required.";
    const digits = String(v).replace(/\D/g, "");
    return digits.length === 10 ? "" : "Phone must be 10 digits.";
  },
  password: (v) => {
    if (!v) return "Password is required.";
    if (v.length < 8) return "Password must be at least 8 characters.";
    if (!/[A-Z]/.test(v)) return "Include at least 1 uppercase letter.";
    if (!/[a-z]/.test(v)) return "Include at least 1 lowercase letter.";
    if (!/[0-9]/.test(v)) return "Include at least 1 digit.";
    if (!/[^A-Za-z0-9]/.test(v)) return "Password must include at least one special character.";
    return "";
  },
};

const generate8DigitId = () => {
  try {
    const arr = new Uint32Array(2);
    window.crypto.getRandomValues(arr);
    const n = Math.abs(arr[0] ^ arr[1]);
    return String(n).slice(0, 8).padEnd(8, "0");
  } catch {
    let out = "";
    for (let i = 0; i < 8; i++) out += Math.floor(Math.random() * 10).toString();
    return out;
  }
};

/* -------------------------
   Component
   ------------------------- */
export default function Register() {
  const navigate = useNavigate();
  const { employee, setEmployee } = useContext(Employee);

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef(null);

  // ensure context exists
  useEffect(() => {
    if (!employee) setEmployee({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // generate id if not present
  useEffect(() => {
    if (!employee?.employeeid) {
      setEmployee((p) => ({ ...(p || {}), employeeid: generate8DigitId(), position: p?.position || "" }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const formValues = useMemo(
    () => ({
      name: employee?.name || "",
      age: employee?.age || "",
      password: employee?.password || "",
      phone: employee?.phone || "",
      email: employee?.email || "",
      position: employee?.position || "",
      employeeid: employee?.employeeid || "",
      image: employee?.image || null,
    }),
    [employee]
  );

  const validateField = useCallback((name, value) => {
    const fn = validators[name];
    if (!fn) return "";
    return fn(value);
  }, []);

  const validateAll = useCallback((values) => {
    const out = {};
    Object.keys(validators).forEach((k) => {
      out[k] = validators[k](values[k] ?? "");
    });
    return out;
  }, []);

  // update value and validation (do NOT mark touched here)
  const handleChange = useCallback(
    (e) => {
      const { name, value, type, files } = e.target;
      const newVal = type === "file" ? files?.[0] ?? null : name === "password" ? value : String(value).trim();

      setEmployee((prev) => ({ ...(prev || {}), [name]: newVal }));

      // update validation state
      const err = validateField(name, newVal);
      setErrors((prev) => ({ ...prev, [name]: err }));
    },
    [setEmployee, validateField]
  );

  // file handled separately (and mark touched)
  const handleFile = useCallback(
    (e) => {
      const file = e.target.files?.[0] ?? null;
      setEmployee((prev) => ({ ...(prev || {}), image: file }));
      setTouched((p) => ({ ...(p || {}), image: true }));
    },
    [setEmployee]
  );

  // mark touched and re-run validation on blur
  const handleBlur = useCallback(
    (e) => {
      const { name } = e.target;
      setTouched((p) => ({ ...(p || {}), [name]: true }));
      const err = validateField(name, formValues[name]);
      setErrors((prev) => ({ ...prev, [name]: err }));
    },
    [validateField, formValues]
  );

  const isFormInvalid = useCallback(() => {
    const validation = validateAll(formValues);
    return Object.values(validation).some((m) => m && m.length);
  }, [formValues, validateAll]);

  const handleSubmit = useCallback(
    async (ev) => {
      ev.preventDefault();
      setSubmitting(true);

      const validation = validateAll(formValues);
      setErrors(validation);
      setTouched({ name: true, age: true, password: true, phone: true, email: true, image: true });

      const hasError = Object.values(validation).some((m) => m && m.length);
      if (hasError) {
        setSubmitting(false);
        return;
      }

      // build form data
      const fd = new FormData();
      fd.append("name", formValues.name);
      fd.append("age", formValues.age);
      fd.append("password", formValues.password);
      fd.append("phone", formValues.phone);
      fd.append("email", formValues.email);
      fd.append("employeeid", formValues.employeeid);
      if (formValues.image) fd.append("image", formValues.image);
      fd.append("position", formValues.position || "");

      try {
        const url = `${process.env.REACT_APP_API}/employee`;
        const res = await axios.post(url, fd, { headers: { "Content-Type": "multipart/form-data" } });

        if (res?.data) {
          // reset only user-editable fields
          setEmployee({ name: "", age: "", password: "", phone: "", email: "", image: null, position: "", employeeid: "" });
          navigate("/");
        } else {
          alert(res?.data?.message || "Registration failed.");
        }
      } catch (err) {
        const message = err?.response?.data?.message || err.message || "An error occurred";
        alert(message);
      } finally {
        setSubmitting(false);
      }
    },
    [formValues, navigate, setEmployee, validateAll]
  );

  return (
    <div className="main-reg">
      <div className="reg-box" role="region" aria-labelledby="register-heading">
        <div className="user-login" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
          <img src={userIcon} alt="user" style={{ width: 56, height: 56, borderRadius: "50%" }} />
          <h1 id="register-heading" style={{ margin: 0, fontSize: 22 }}>Add Employee</h1>
        </div>

        <form className="reg-form" onSubmit={handleSubmit} noValidate>
          {/* Name */}
          <div className="reg-row">
            <label htmlFor="name">Name</label>
            <div className="reg-field-group">
              <input
                id="name"
                name="name"
                className="reg-field"
                type="text"
                value={formValues.name}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={!!errors.name}
                aria-describedby="err-name"
                autoComplete="name"
              />
              <div id="err-name" className="error" role="alert">{touched.name && errors.name ? errors.name : ""}</div>
            </div>
          </div>

          {/* Age */}
          <div className="reg-row">
            <label htmlFor="age">Age</label>
            <div className="reg-field-group">
              <input
                id="age"
                name="age"
                className="reg-field"
                type="text"
                value={formValues.age}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={!!errors.age}
                aria-describedby="err-age"
              />
              <div id="err-age" className="error" role="alert">{touched.age && errors.age ? errors.age : ""}</div>
            </div>
          </div>

          {/* Email */}
          <div className="reg-row">
            <label htmlFor="email">Email</label>
            <div className="reg-field-group">
              <input
                id="email"
                name="email"
                className="reg-field"
                type="email"
                value={formValues.email}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={!!errors.email}
                aria-describedby="err-email"
                autoComplete="email"
              />
              <div id="err-email" className="error" role="alert">{touched.email && errors.email ? errors.email : ""}</div>
            </div>
          </div>

          {/* Password */}
          <div className="reg-row">
            <label htmlFor="password">Password</label>
            <div className="reg-field-group">
              <input
                id="password"
                name="password"
                className="reg-field"
                type="password"
                value={formValues.password}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={!!errors.password}
                aria-describedby="err-password"
                autoComplete="new-password"
              />
              <div id="err-password" className="error" role="alert">{touched.password && errors.password ? errors.password : ""}</div>
            </div>
          </div>

          {/* Phone */}
          <div className="reg-row">
            <label htmlFor="phone">Phone</label>
            <div className="reg-field-group">
              <input
                id="phone"
                name="phone"
                className="reg-field"
                type="text"
                value={formValues.phone}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={!!errors.phone}
                aria-describedby="err-phone"
                maxLength={14}
                autoComplete="tel"
              />
              <div id="err-phone" className="error" role="alert">{touched.phone && errors.phone ? errors.phone : ""}</div>
            </div>
          </div>

          {/* Profile */}
          <div className="reg-row">
            <label htmlFor="image">Profile</label>
            <div className="reg-field-group">
              <input
                id="image"
                name="image"
                type="file"
                accept="image/*"
                ref={fileRef}
                onChange={handleFile}
                className="reg-field"
                aria-describedby="err-image"
              />
              <div id="err-image" className="error" role="alert">{touched.image && errors.image ? errors.image : ""}</div>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "center", marginTop: 8 }}>
            <button type="submit" className="btn btn-orange" disabled={submitting || isFormInvalid()} aria-disabled={submitting || isFormInvalid()}>
              {submitting ? "processing..." : "Add Employee"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
