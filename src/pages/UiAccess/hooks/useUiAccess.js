
// File: useUiAccess.js
// Purpose: Manage UI Access state (rows = list of Role ↔ UI Screen mappings)

import { useState, useEffect, useMemo } from "react";
import {
  getRole,
  getDomain,
  getModule,
  getAccessByRole,
  updateUiAccessBulk
} from "../services/service.js";
import { UI_ACCESS_COLUMNS } from "../constants/uiAccessColumns.js";
import { useUser } from "../../../core/access/userContext.jsx";

export const useUiAccess = () => {

  /* ---------------- State ---------------- */
  const [rows, setRows] = useState([]);
  const [savedRows, setSavedRows] = useState([]);
  const [loading, setLoading] = useState(false);

  // LOVs
  const [roles, setRoles] = useState([]);
  const [domain, setDomain] = useState([]);
  const [modules, setModules] = useState([]);

  // Filter selections
  const [selectedRole, setSelectedRole] = useState("");
  const [selectedDomain, setSelectedDomain] = useState("");
  const [selectedModule, setSelectedModule] = useState("");
  const [showUnassignedOnly, setShowUnassignedOnly] = useState(false);

  const { user, userInfo } = useUser();
  const columns = UI_ACCESS_COLUMNS;

  /* ---------------- Load LOVs ---------------- */
  useEffect(() => {
    const fetchLovs = async () => {
      try {
        const roleResp = await getRole({ gameId: userInfo.gameId });
        setRoles(roleResp.data?.data || []);

        const domainResp = await getDomain({ gameId: userInfo.gameId });
        setDomain(domainResp.data?.data || []);

        const moduleResp = await getModule({ gameId: userInfo.gameId });
        setModules(moduleResp.data?.data || []);
      } catch {
        setRoles([]);
        setDomain([]);
        setModules([]);
      }
    };

    if (userInfo?.gameId) fetchLovs();
  }, [userInfo?.gameId]);

  /* ---------------- Load Access By Role ---------------- */
  const loadAccessByRole = async (roleId) => {
    if (!roleId || !userInfo?.gameId) return;

    setLoading(true);

    try {
      const resp = await getAccessByRole({
        gameId: userInfo.gameId,
        rlId: roleId
      });

      const gridRows = resp.data?.data || [];

      const normalized = gridRows.map(r => ({
        ...r,
        Assigned: Number(r.Assigned)
      }));

      setRows(normalized);
      setSavedRows(normalized);
    } catch (err) {
      console.error("Error loading UI access:", err);
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- Key Helper ---------------- */
  const getKey = (r) => `${r.Game_Id}_${r.RL_Id}_${r.UI_Id}`;

  /* ---------------- Core Updater ---------------- */
  const updateAssigned = (targetRows, targetKey, value, targetKeys = []) => {
    const newAssigned = value ? 1 : 0;

    return targetRows.map(r => {
      const key = getKey(r);

      if (targetKey === "__BULK__" && !targetKeys.includes(key)) return r;
      if (targetKey !== "__BULK__" && key !== targetKey) return r;

      return {
        ...r,
        Assigned: newAssigned,
        Permission_Enabled: newAssigned,
        Can_View: newAssigned,
        Can_Create: 0,
        Can_Edit: 0,
        Can_Delete: 0,
        Can_Approve: 0,
        Can_Execute: 0
      };
    });
  };

  /* ---------------- Single Row Toggle ---------------- */
  const handleAssignedChange = (rowData, value) => {
    const key = getKey(rowData);
    setRows(prev => updateAssigned(prev, key, value));
  };

  /* ---------------- Bulk Toggle ---------------- */
  const bulkAssign = (value) => {
    setRows(prev => {
      const filteredKeys = filteredRows.map(r => getKey(r));
      return updateAssigned(prev, "__BULK__", value, filteredKeys);
    });
  };

  /* ---------------- Filter Rows ---------------- */
  const filteredRows = useMemo(() => {
    return rows.filter(r => {
      if (selectedDomain && r.Domain_Code !== selectedDomain) return false;
      if (selectedModule && r.Module_Code !== selectedModule) return false;
      if (showUnassignedOnly && Number(r.Assigned) === 1) return false;
      return true;
    });
  }, [rows, selectedDomain, selectedModule, showUnassignedOnly]);

  /* ---------------- Save Access Data ---------------- */
  const saveAccessData = async () => {
    setLoading(true);

    try {
      const changedRows = rows.filter(r => {
        const original = savedRows.find(s => getKey(s) === getKey(r));
        return original && Number(original.Assigned) !== Number(r.Assigned);
      });

      if (changedRows.length === 0) {
        return {
          sucValue: 0,
          message: "No changes to save"
        };
      }

      const resp = await updateUiAccessBulk({
        rows: changedRows,
        approvedBy: user?.userId
      });

      const sucValue = resp.data?.sucValue ?? -1;
      const message = resp.data?.message || "Save failed";

      if (sucValue === 0) {
        setSavedRows([...rows]);
      }

      return { sucValue, message };

    } catch (err) {
      console.error("Error saving UI access:", err);

      return {
        sucValue: -1,
        message: err.response?.data?.message || "Unable to save UI access"
      };

    } finally {
      setLoading(false);
    }
  };

  /* ---------------- Cancel Edit ---------------- */
  const cancelEdit = () => {
    setRows([...savedRows]);
  };

  /* ---------------- Change Detection ---------------- */
  const hasChanges = useMemo(() => {
    return rows.some(r => {
      const original = savedRows.find(s => getKey(s) === getKey(r));
      return original && Number(original.Assigned) !== Number(r.Assigned);
    });
  }, [rows, savedRows]);

  /* ---------------- Return Hook API ---------------- */
  return {
    rows: filteredRows,
    loading,
    columns,
    handleAssignedChange,
    bulkAssign,
    saveAccessData,
    cancelEdit,
    roles,
    domain,
    modules,
    selectedRole,
    setSelectedRole,
    selectedDomain,
    setSelectedDomain,
    selectedModule,
    setSelectedModule,
    loadAccessByRole,
    showUnassignedOnly,
    setShowUnassignedOnly,
    hasChanges
  };
};
