     C****************************************************************
     C*  Fixed Format RPGLE Test Program                          *
     C****************************************************************
     C*
     C      PGMNAME       BEGSR
     C                    CLEAR     FLD1
     C                    MOVEL     'HELLO'   FLD1
     C*
12345C      IF-START     IF        FLD1 = *BLANKS
12345C                    MOVEL     'WORLD'   FLD2
12345C      IF-START     ENDIF
     C*
     C      SELECT01     SELECT
     C                    WHEN      FLD1 = 'HELLO'
     C                    MOVEL     'FOUND'   FLD3
     C                    WHEN      FLD1 = 'TEST'
     C                    MOVEL     'OTHER'   FLD3
     C                    OTHER
     C                    MOVEL     'DEFAULT' FLD3
     C      SELECT01     ENDSL
     C*
     C      DO-LOOP      DO        10        X
     C                    ADD       1         COUNTER
     C      DO-LOOP      ENDDO
     C*
     C      DOW-START    DOW       X < 100
     C                    ADD       1         X
     C      DOW-START    ENDDO
     C*
     C      FOR-LOOP     FOR       Y         1         10        1
     C                    ADD       Y         TOTAL
     C      FOR-LOOP     ENDFOR
     C*
     C      PGMNAME      ENDSR
     C*
     C****************************************************************
     C*  Main Procedure                                           *
     C****************************************************************
     C*
     C      MAIN          BEGSR
     C                    EXSR      PGMNAME
     C                    MOVE      *ON       *INLR
     C      MAIN          ENDSR
     C*
     C****************************************************************
     C*  File Definition Specifications (H Spec)                 *
     C****************************************************************
     C*
     H*
     H DATEDIT(*DMY) TIMFMT(*HMS:)
     H*
     C****************************************************************
     C*  File Definition Specifications (F Spec)                   *
     C****************************************************************
     C*
     F*
     F FILENAME   IF   E           K DISK
     F*
     C****************************************************************
     C*  File Definition Specifications (E Spec)                   *
     C****************************************************************
     C*
     F*
     F*
     C****************************************************************
     C*  Data Definition Specifications (D Spec)                   *
     C****************************************************************
     C*
     D*
     D FLD1            S             10A
     D FLD2            S             10A
     D FLD3            S             10A
     D*
     D COUNTER         S              5  0
     D TOTAL           S              5  0
     D X               S              5  0
     D Y               S              5  0
     D*
     C****************************************************************
     C*  Calculation Specifications (C Spec)                        *
     C****************************************************************
     C*
     C*
     C****************************************************************
     C*  Input Specifications (I Spec)                             *
     C****************************************************************
     C*
     C*
     C****************************************************************
     C*  Output Specifications (O Spec)                            *
     C****************************************************************
     C*
     C*
     C****************************************************************
     C*  Procedure Interface (PI Spec)                             *
     C****************************************************************
     C*
     C*
     C****************************************************************
     C*  Procedure Specification (P Spec)                          *
     C****************************************************************
     C*
