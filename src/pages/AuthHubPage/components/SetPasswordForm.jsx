// File: src/pages/AuthHubPage/components/SetPasswordForm.jsx
// Collect password and create complete user profile

// React and UI libraries
import React, { useState, useEffect, useRef } from "react";
import {
  TextField,
  Button,
  Box,
  Typography,
  InputAdornment,
  IconButton,
  Divider
} from "@mui/material";
import { Visibility, VisibilityOff } from "@mui/icons-material";
import { registerUser } from "../services/authApiService.js";

// Check whether the browser can mask a text box
const canMask = window.CSS?.supports?.("-webkit-text-security", "disc");

// Use a text box if it can be masked, else a normal password box
const secretType = (visible) => (canMask || visible ? "text" : "password");

// Turn off autofill and spelling tools, and show dots
const secretProps = (visible) => ({
  autoComplete: "off",
  spellCheck: false,
  autoCapitalize: "none",
  autoCorrect: "off",
  style: { WebkitTextSecurity: visible ? "none" : "disc" }
});

const SetPasswordForm = ({ userContext, onSuccess, onBack }) => {

  // Screen state
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Password form state
  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: ""
  });

  // Track whether the component is still on screen
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Update one field and clear the error
  const handleChange = (field) => (e) => {
    setErrorMessage("");
    setFormData({ ...formData, [field]: e.target.value });
  };

  // Validate inputs before saving
  const validateForm = () => {
    if (!userContext) {
      setErrorMessage("Registration session expired. Please register again.");
      return false;
    }
    if (!formData.password.trim()) {
      setErrorMessage("Password is required.");
      return false;
    }
    if (formData.password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return false;
    }
    return true;
  };

  // Create the user account
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!validateForm()) return;

    setLoading(true);

    try {
      // Call the register API
      const res = await registerUser({
        name: userContext.userName,
        email: userContext.email,
        password: formData.password,
        pfId: userContext.professionId,
        countryId: userContext.countryId,
        cmdLine: "Add_User"
      });

      // Ignore the result if the screen was closed
      if (!isMounted.current) return;

      // Success: continue to enrolment or home page
      if (res.data?.sucValue === 0) {
        onSuccess({
          userId: res.data.data?.userId,
          email: userContext.email,
          status: "ACTIVE"
        });
      } else {
        setErrorMessage(
          res.data?.message || "Failed to create account. Please try again."
        );
      }

    } catch (err) {
      // Log detail and show a simple message
      console.error("Password Setup Error:", err);

      if (isMounted.current) {
        setErrorMessage(
          err?.response?.data?.message ||
          "Unable to create account. Please try again."
        );
      }
    } finally {
      // Re-enable the buttons
      if (isMounted.current) {
        setLoading(false);
      }
    }
  };

  // Guard against missing registration details
  if (!userContext) {
    return (
      <Box sx={{ mt: 2 }}>
        <Typography color="error" variant="body2">
          Registration session expired. Please restart registration.
        </Typography>
        <Button fullWidth variant="outlined" sx={{ mt: 2 }} onClick={onBack}>
          Back
        </Button>
      </Box>
    );
  }

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      autoComplete="off"
      sx={{ mt: 1, display: "flex", flexDirection: "column", gap: 1 }}
    >

      {/* Heading */}
      <Typography variant="subtitle1" fontWeight={600}>
        Set Your Password
      </Typography>

      {/* Account display */}
      <Typography variant="body2" color="text.secondary">
        Account: {userContext.email}
      </Typography>

      <Divider sx={{ my: 1 }} />

      {/* Password input */}
      <TextField
        fullWidth
        label="Password"
        name="omtpKey"
        size="small"
        type={secretType(showPassword)}
        inputProps={secretProps(showPassword)}
        value={formData.password}
        onChange={handleChange("password")}
        helperText="Your OMTP password (not Google). Minimum 6 characters"
        InputProps={{
          endAdornment: (
            <InputAdornment position="end">
              <IconButton onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <VisibilityOff /> : <Visibility />}
              </IconButton>
            </InputAdornment>
          )
        }}
      />

      {/* Confirm password input */}
      <TextField
        fullWidth
        label="Confirm Password"
        name="omtpKeyRepeat"
        size="small"
        type={secretType(showConfirmPassword)}
        inputProps={secretProps(showConfirmPassword)}
        value={formData.confirmPassword}
        onChange={handleChange("confirmPassword")}
        InputProps={{
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
              </IconButton>
            </InputAdornment>
          )
        }}
      />

      {/* Error message */}
      {errorMessage && (
        <Typography color="error" variant="body2">
          {errorMessage}
        </Typography>
      )}

      {/* Action buttons */}
      <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
        <Button fullWidth variant="outlined" onClick={onBack} disabled={loading}>
          Cancel
        </Button>
        <Button
          type="submit"
          fullWidth
          variant="contained"
          disabled={loading}
          sx={{ fontWeight: 600, textTransform: "none", borderRadius: 2 }}
        >
          {loading ? "Creating..." : "Set Password"}
        </Button>
      </Box>

    </Box>
  );
};

export default SetPasswordForm;