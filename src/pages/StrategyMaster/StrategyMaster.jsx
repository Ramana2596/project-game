
import { Box } from "@mui/material";
import { useEffect, useState } from "react";
import {
  getStrategyMaster,
  addStrategyMaster,
  updateStrategyMaster,
  deleteStrategyMaster,
} from "./services/service.js";
import PageTable from "./components/PageTable.jsx";
import { useUser } from "../../core/access/userContext.jsx";
import ToastMessage from "../../components/ToastMessage.jsx";
import { useLoading } from "../../hooks/loadingIndicatorContext.jsx";

// Strategy Master page: shows the table and handles add, update and delete calls
export default function StrategyMaster() {
  const { setIsLoading } = useLoading();
  const { userInfo } = useUser();

  const [actionsOn, setActionsOn] = useState(false);
  const [shouldFetch, setShouldFetch] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState({
    severity: "",
    message: "",
    isVisible: false,
  });
  const [rows, setRows] = useState([]);

  const gameId = userInfo?.gameId;
  const createdBy = userInfo?.userId;
  const query = { gameId, cmdLine: "Get_Info" };

  // Shows a toast message with the given severity
  const notify = (severity, message) =>
    setToast({ severity, message, isVisible: true });

  // Extracts the API error message
  const errText = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Unexpected error";

  // Fetches Strategy Master data
  useEffect(() => {
    if (!shouldFetch || !gameId) return;

    let active = true;

    const fetchData = async () => {
      setIsLoading(true);

      try {
        const res = await getStrategyMaster(query);

        if (!active) return;

        setRows(res.data?.data ?? res.data ?? []);
        setActionsOn(true);
        notify("success", "Strategy Master data loaded successfully");
      } catch (error) {
        if (!active) return;

        setActionsOn(false);
        notify("error", "Error fetching Strategy Master: " + errText(error));
      } finally {
        if (active) {
          setIsLoading(false);
          setShouldFetch(false);
        }
      }
    };

    fetchData();

    return () => {
      active = false;
    };
  }, [shouldFetch, gameId]);

  // Starts the initial fetch when gameId becomes available
  useEffect(() => {
    if (gameId) setShouldFetch(true);
  }, [gameId]);

  // Hides the toast automatically after 5 seconds
  useEffect(() => {
    if (!toast.isVisible) return;

    const timer = setTimeout(
      () => setToast((prev) => ({ ...prev, isVisible: false })),
      5000
    );

    return () => clearTimeout(timer);
  }, [toast.isVisible]);

  // Maps table rows to the payload format for add and update calls
  const toPayload = (list) =>
    (list ?? []).map((row) => ({
      gameId,
      strategyId: row?.Strategy_Id,
      strategy: row?.Strategy,
      businessEnabler: row?.Business_Enabler,
      beCode: row?.BE_Code,
      costType: row?.Cost_Type,
      mutualGroup: row?.Exclsuive_Group,
    }));

  // Maps table rows to the minimal payload needed for delete calls
  const toDeletePayload = (list) =>
    (list ?? []).map((row) => ({
      gameId,
      strategyId: row?.Strategy_Id,
    }));

  // Checks the API response using the stored procedure output
  const checkResponse = (res) => {
    const result = res?.data;

    if (result?.sucValue !== 0) {
      throw new Error(result?.message || "Strategy Master operation failed");
    }

    return result;
  };

  // Sends new rows to the Add API
  const addRows = async (newRows) => {
    if (!newRows?.length) return;

    const res = await addStrategyMaster({
      createdBy,
      strategyMasterArray: toPayload(newRows),
    });

    const result = checkResponse(res);
    notify("success", result.message || "Strategy Master data added successfully");
  };

  // Sends edited rows and removed rows to their respective APIs
  const saveRows = async (editedRows, removedRows) => {
    if (editedRows?.length) {
      const res = await updateStrategyMaster({
        createdBy,
        strategyMasterArray: toPayload(editedRows),
      });

      const result = checkResponse(res);
      notify("success", result.message || "Strategy Master data updated successfully");
    }

    if (removedRows?.length) {
      const res = await deleteStrategyMaster({
        createdBy,
        strategyMasterArray: toDeletePayload(removedRows),
      });

      const result = checkResponse(res);
      notify("success", result.message || "Strategy Master data deleted successfully");
    }
  };

  // Handles Add, Update and Delete submissions
  const handleSubmit = async (changedRows, removedRows, isEdit) => {
    if (!actionsOn || isSaving) return;

    if (!changedRows?.length && !removedRows?.length) {
      notify("info", "No changes to save");
      return;
    }

    if (!Number.isInteger(createdBy) || createdBy <= 0) {
      notify("error", "Valid logged-in user ID is required");
      return;
    }

    setIsSaving(true);
    setIsLoading(true);

    try {
      if (isEdit) {
        await saveRows(changedRows, removedRows);
      } else {
        await addRows(changedRows);
      }

      setShouldFetch(true);
    } catch (error) {
      notify("error", errText(error));
    } finally {
      setIsSaving(false);
      setIsLoading(false);
    }
  };

  // Renders the data table and toast notification
  return (
    <Box sx={{ flexGrow: 1 }}>
      <PageTable
        tableData={rows}
        isEnableTableActions={actionsOn && !isSaving}
        onSubmitApiCall={handleSubmit}
      />

      <ToastMessage
        open={toast.isVisible}
        severity={toast.severity}
        message={toast.message}
      />
    </Box>
  );
}