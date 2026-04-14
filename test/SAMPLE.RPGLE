** @(#) SAMPLERPG.RPGLE 1.1
     * Sample RPGLE program with various folding blocks
     *
     * This is a comment block that should fold

     H DFTNAME(*USRSPC) BNDDIR('SAMPLE')

     D/COPY QCOPYBOOK,SAMPLE_H
     D/COPY QCOPYBOOK,MYSTRUCT

     Dcl-PI *n;
       p_file           LikeDs(FileDs)    Const;
       p_options        LikeDs(OptionsDs) Const;
     End-PI;

     Dcl-S fileHandle     Pointer;
     Dcl-S result         LikeDs(ResultDs);

      /FREE
       // Initialize
       fileHandle = OpenFile(p_file.path);
       if fileHandle = *NULL;
         result.status = 'ERROR';
         return;
       endif;

       Select;
         When p_options.mode = 'READ';
           result = ReadFile(fileHandle);
         When p_options.mode = 'WRITE';
           result = WriteFile(fileHandle);
         When p_options.mode = 'DELETE';
           result = DeleteFile(fileHandle);
         Other;
           result.status = 'INVALID';
       EndSl;

       if result.status = 'OK';
         ProcessData(result.data);
       endif;

       CloseFile(fileHandle);

       return;
      /END-FREE

     BegSR ErrorHandler;
       result.status = 'ERROR';
       result.message = 'An error occurred';
       *INLR = *ON;
       Return;
     EndSR;

     BegSR Cleanup;
       if fileHandle <> *NULL;
         CloseFile(fileHandle);
       endif;
       *INLR = *ON;
     EndSR;
