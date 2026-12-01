-- 006_realtime_rowversion.sql
-- Replaces collision-prone CHECKSUM_AGG(BINARY_CHECKSUM(*)) polling with
-- monotonic SQL Server ROWVERSION columns on QueueItem and Score, plus an
-- actor index on AuditLog for fast per-person audit queries.

SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

IF COL_LENGTH('dbo.QueueItem', 'RowVer') IS NULL
BEGIN
    ALTER TABLE dbo.QueueItem ADD RowVer ROWVERSION NOT NULL;
END
GO

IF COL_LENGTH('dbo.Score', 'RowVer') IS NULL
BEGIN
    ALTER TABLE dbo.Score ADD RowVer ROWVERSION NOT NULL;
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = 'IX_AuditLog_PerformedBy_CreatedAt' AND object_id = OBJECT_ID('dbo.AuditLog')
)
BEGIN
    CREATE INDEX IX_AuditLog_PerformedBy_CreatedAt
        ON dbo.AuditLog (PerformedBy, CreatedAt DESC);
END
GO
