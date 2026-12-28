// File: src/pages/AuthHubPage/components/ForgotPasswordForm.jsx
// Collect user email to trigger password recovery sequence

import React, { useState, useEffect, useRef } from "react";
import {
  TextField,
  Button,
  Box,
  Typography
} from "@mui/material";
import { requestPasswordReset } from "../services/authApiService.js";

// InitialEmail prop (email) payload from the parent
const ForgotPasswordForm = ({ initialEmail, onSuccess, onBack }) => {

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [email, setEmail] = useState(initialEmail || "");

  // LIFECYCLE CONTROLLER
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const handleChange = (e) => {
    setErrorMessage("");
    setEmail(e.target.value);
  };

  const validateForm = () => {
    if (!email) {
      setErrorMessage("Email address is required.");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setErrorMessage("Please enter a valid email address.");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!validateForm()) return;

    setLoading(true);

    try {
      // API call to send the recovery payload
      const res = await requestPasswordReset({
        gameId: "OpsMgt",
        email: email,
        //        cmdLine: "Reset_Password_Request" 
      });

      // Ignore the result if the screen was closed
      if (!isMounted.current) return;

      // Accept either success field
      if ((res.data?.sucValue ?? res.data?.returnValue) === 0) {
        onSuccess("Email sent. Click the link to set a new password");
      } else {
        setErrorMessage("We couldn't email the link. Please try again.");
      }

    } catch (err) {
      console.error("Forgot Password Error:", err);

      if (isMounted.current) {
        setErrorMessage("Something went wrong. Please try again.");
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      autoComplete="off"
      sx={{
        mt: 1,
        display: "flex",
        flexDirection: "column",
        gap: 1
      }}
    >

      <Box>
        <TextField
          fullWidth
          label="Email Address"
          name="email"
          type="email"
          size="small"
          value={email}
          onChange={handleChange}
          disabled={loading}
          placeholder="example@domain.com"
        />
      </Box>

      {errorMessage && (
        <Typography color="error" variant="body2" sx={{ mt: 0.5 }}>
          {errorMessage}
        </Typography>
      )}

      <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
        <Button
          fullWidth
          variant="outlined"
          onClick={onBack}
          disabled={loading}
        >
          Back
        </Button>

        <Button
          type="submit"
          fullWidth
          variant="contained"
          disabled={loading}
          sx={{
            fontWeight: 600,
            textTransform: "none",
            borderRadius: 2
          }}
        >
          {loading ? "Sending..." : "Send Reset Link"}
        </Button>
      </Box>
    </Box>
  );
};

export default ForgotPasswordForm;