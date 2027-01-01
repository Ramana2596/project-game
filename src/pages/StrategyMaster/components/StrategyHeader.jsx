// Purpose: Page header showing the screen title and subtitle.
import { Box, Typography } from "@mui/material";
import { colors, layoutStyle, masterTypo } from "../../../ux/styles";

export default function StrategyHeader() {
  return (
    <Box sx={{ ...layoutStyle.pageHeader, mb: 1, gap: 0 }}>
      <Typography component="h1" sx={{ ...masterTypo.h3, color: colors.title }}>Strategy Master</Typography>
      <Typography sx={{ ...masterTypo.body1, color: colors.subtitle }}>
        Add, update and activate the strategies.
      </Typography>
    </Box>
  );
}