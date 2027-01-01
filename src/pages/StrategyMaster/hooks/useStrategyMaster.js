/**
 * Name: useStrategyMaster | Module: Strategy Master
 * Purpose: data loading, saving and status change
 * AI Tags: strategy, master-data, lov
 */
import { useCallback, useEffect, useState } from "react";
import * as service from "../services/service";
import { useUser } from "../../../core/access/userContext.jsx";
import { useLoading } from "../../../hooks/loadingIndicatorContext.jsx";

const list = (res) => res.data?.data ?? res.data ?? [];
const errText = (e) =>
  e?.response?.data?.message || e?.response?.data?.error || e?.message || "Unexpected error";

export default function useStrategyMaster() {
  const { userInfo } = useUser();
  const { setIsLoading } = useLoading();
  const gameId = userInfo?.gameId;
  const createdBy = userInfo?.userId;

  const [rows, setRows] = useState([]);
  const [options, setOptions] = useState({ enablers: [], costTypes: [] });
  const [isBusy, setIsBusy] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [toast, setToast] = useState({ open: false, severity: "info", message: "" });

  const notify = (severity, message) => setToast({ open: true, severity, message });
  const closeToast = () => setToast((t) => ({ ...t, open: false }));

  // Load the list and both dropdowns together.
  const load = useCallback(async () => {
    if (!gameId) return;
    setIsBusy(true);
    setIsLoading(true);
    try {
      const [info, be, cost] = await Promise.all(
        ["Get_Info", "Get_Enabler", "Get_Cost_Type"].map((cmdLine) =>
          service.getStrategyMaster({ gameId, cmdLine })
        )
      );
      setOptions({
        enablers: list(be).map((d) => ({ value: d.BE_Code, label: d.Business_Enabler })),
        costTypes: list(cost).map((d) => ({ value: d.Cost_Type, label: d.Description ?? d.Cost_Type })),
      });
      setRows(
        list(info).map((r) => ({
          id: r.Strategy_Id,
          strategy: r.Strategy ?? "",
          beCode: r.BE_Code ?? "",
          enabler: r.Business_Enabler ?? "",
          costType: r.Cost_Type ?? "",
          group: r.Exclusive_Group ?? "",
          isCapital: r.Is_Capital == null ? null : Boolean(r.Is_Capital),
          isActive: r.Is_Active == null ? null : Boolean(r.Is_Active),
        }))
      );
      setIsReady(true);
    } catch (error) {
      setIsReady(false);
      notify("error", `Couldn’t load strategies: ${errText(error)}`);
    } finally {
      setIsBusy(false);
      setIsLoading(false);
    }
  }, [gameId]);

  useEffect(() => {
    load();
  }, [load]);

  // Send one add or update, check the result, then refresh.
  const run = async (apiCall, r) => {
    if (!Number.isInteger(createdBy) || createdBy <= 0) {
      notify("error", "A valid logged-in user ID is required");
      return false;
    }
    setIsBusy(true);
    setIsLoading(true);
    try {
      const item = {
        gameId,
        strategyId: r.id,
        strategy: r.strategy.trim(),
        beCode: r.beCode,
        costType: r.costType,
        mutualGroup: r.group.trim(),
        isCapital: r.isCapital,
        isActive: r.isActive,
      };
      const { data } = await apiCall({ createdBy, strategyMasterArray: [item] });
      if (data?.sucValue !== 0) {
        const failed = data?.data?.find((x) => x.sucValue !== 0);
        throw new Error(failed?.message || data?.message || "The operation failed");
      }
      notify("success", data.data?.[0]?.message || data.message || "Saved");
      await load();
      return true;
    } catch (error) {
      notify("error", errText(error));
      return false;
    } finally {
      setIsBusy(false);
      setIsLoading(false);
    }
  };

  const save = (form, id) =>
    run(id ? service.updateStrategyMaster : service.addStrategyMaster, { ...form, id });

  const setActive = (row, isActive) =>
    run(service.updateStrategyMaster, { ...row, isActive });

  return { rows, options, isBusy, isReady, toast, closeToast, save, setActive, reload: load };
}