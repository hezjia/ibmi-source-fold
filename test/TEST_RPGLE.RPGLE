** ==================================================================
**  TESTRPG.RPGLE
**  Comprehensive test file for RPGLE code folding
** ==================================================================

     H DFTNAME(*USRSPC) BNDDIR('TEST')
     H OPTION(*SRCSTMT)

     D/COPY QCOPYBOOK,HEADER_H
     D/COPY QCOPYBOOK,TYPES_D

/** ==================================================================
 **  COMMENT BLOCK TEST
 **  This multi-line comment should fold
 **  Multiple lines of comments
 ** ================================================================== */

/* Block Comment Test */
/*
 * Another block comment
 * That spans multiple lines
 */

     Dcl-PI *n;
       p_FileName     LikeDs(FileDs_t)  Const;
       p_Mode         LikeDs(Mode_t)   Const;
     End-PI;

     Dcl-PI *n;
       p_Handle       Pointer;
       p_Path         LikeDs(PathDs_t);
     End-PI;

     Dcl-S handle        Pointer;
     Dcl-S status       LikeDs(Status_t);
     Dcl-S index        Int(10) Inz(0);
     Dcl-S dataBuffer   Char(32767);

      /FREE
       // Single line comment test

       /** Free-form comment block
        * that should fold
        */

       handle = OpenFile(p_FileName.path);
       if handle = *NULL;
         status = 'ERROR';
         return;
       endif;

       Select;
         When p_Mode.mode = 'READ';
           dataBuffer = ReadData(handle);
         When p_Mode.mode = 'WRITE';
           WriteData(handle : dataBuffer);
         When p_Mode.mode = 'DELETE';
           DeleteData(handle);
         Other;
           status = 'INVALID';
       EndSl;

       Dow index < 100;
         index = index + 1;
         if index = 50;
           Leave;
         endif;
       EndDo;

       For index = 1 to 10;
         ProcessItem(index);
       EndFor;

       if status = 'OK';
         Commit;
       else;
         Rollback;
       endif;

       CloseFile(handle);

       return;
      /END-FREE

     BegSR ErrorHandler;
       status = 'ERROR';
       status.message = 'Error occurred';
       *INLR = *ON;
       Return;
     EndSR;

     BegSR Cleanup;
       if handle <> *NULL;
         CloseFile(handle);
       endif;
       *INLR = *ON;
     EndSR;

     BegSR ValidateInput;
       if p_FileName.path = *BLANKS;
         status = 'ERROR';
         status.message = 'Invalid path';
       endif;
     EndSR;

     BegSR ProcessItem;
       Dcl-PI *n;
         p_Index     Int(10) Const;
       End-PI;
       Dcl-S result  Char(50);
       result = 'Processing item ' + %Char(p_Index);
     EndSR;

     BegSR HandleSubroutine;
       Dcl-S nestedVar Char(100);
       Dcl-S counter  Int(5);
       Dcl-S innerSrResult Char(50);

        /FREE
         nestedVar = 'Nested';
         counter = 0;

         Dow counter < 10;
           counter = counter + 1;
           if counter > 5;
             Leave;
           endif;
         EndDo;

         return;
        /END-FREE

       BegSR InnerSubroutine;
         Dcl-S innerData Char(20);
         innerData = 'Inner data';
       EndSR;
     EndSR;
