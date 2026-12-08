// file StrategyBenefit.jsx
// Purpose: Render Strategy Benefit page

import { Box } from "@mui/material";
import { useEffect, useState } from "react";
import GenericTable from "../../components/GenericTable.jsx";
import { useUser } from "../../core/access/userContext.jsx";
import { getStrategyBenefit } from "./services/service.js";
import { pageConstants } from "./constants/pageConstants.js";

export default function StrategyBenefit() {
    const { userInfo } = useUser();
    const gameId = userInfo?.gameId;

    const [tableData, setTableData] = useState([]);

    useEffect(() => {
        if (!gameId) return;

        getStrategyBenefit({ gameId })
            .then((response) => {
                setTableData(response.data?.data || []);
            })
            .catch((err) => {
                console.error("Strategy Benefit Error:", err);
                setTableData([]);
            });
    }, [gameId]);

    return (
        <Box sx={{ flexGrow: 1 }}>
            <GenericTable
                inputTableHeadings={pageConstants.tableHeading}
                inputTableData={tableData}
                ifNoData={null}
                highlightColumnsByField={pageConstants.highlightedColumns}
                hiddenColumns={pageConstants.hiddenColumns}
            />
        </Box>
    );
}
