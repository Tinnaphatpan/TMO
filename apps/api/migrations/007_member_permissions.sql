-- 007_member_permissions.sql
-- Granular per-user action permissions for the Admin Member Permission Matrix.

SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

IF OBJECT_ID('dbo.UserPermission', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.UserPermission (
        Id            UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_UserPermission_Id DEFAULT NEWID(),
        UserId        UNIQUEIDENTIFIER NOT NULL,
        PermissionKey VARCHAR(80)      NOT NULL,
        Granted       BIT              NOT NULL CONSTRAINT DF_UserPermission_Granted DEFAULT 1,
        UpdatedAt     DATETIME2        NOT NULL CONSTRAINT DF_UserPermission_UpdatedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_UserPermission PRIMARY KEY (Id),
        CONSTRAINT UQ_UserPermission_User_Key UNIQUE (UserId, PermissionKey),
        CONSTRAINT FK_UserPermission_User FOREIGN KEY (UserId) REFERENCES [User] (Id) ON DELETE CASCADE
    );

    CREATE INDEX IX_UserPermission_UserId ON dbo.UserPermission (UserId);
END
GO
