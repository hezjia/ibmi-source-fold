# Test Files

These files are for testing the IBMi Source Fold extension.

## Test Folding

1. Press **F5** in VS Code (with extension loaded)
2. Open one of these test files
3. Look for folding indicators in the gutter (left margin)
4. Click on the folding icons to collapse/expand code blocks

## Expected Folding

### SAMPLE.RPGLE
- Comment block at top (lines 1-4)
- Procedure interface (Dcl-PI...End-PI)
- /FREE.../END-FREE block
- Subroutines (BegSR...EndSR)

### SAMPLE.CLL
- Comment block at top
- DCL variable declarations
- IF blocks
- SELECT/WHEN blocks

### SAMPLE.DSPF
- Comment blocks
- Record format SREEN01
- Record format SCRNDETAIL
- Key specifications
