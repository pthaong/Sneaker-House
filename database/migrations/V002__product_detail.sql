
-- =========================================================
-- SNEAKER HOUSE - PRODUCT DETAIL
-- MIGRATION V002
--
-- Tables:
--   dbo.product_variants
--   dbo.product_images
--
-- Nguyen tac:
-- 1. Backup Database truoc khi chay.
-- 2. Khong xoa bang hoac du lieu dang co.
-- 3. Khong tao trung Foreign Key / Unique Index.
-- 4. Ho tro NVARCHAR cho mau sac va size.
-- 5. Khong chen du lieu Adidas Samba thu nghiem.
-- 6. Chay trong transaction, rollback khi co loi.
-- =========================================================

SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @ExpectedDatabase SYSNAME =
    N'REPLACE_WITH_DATABASE_NAME';

IF @ExpectedDatabase = N'REPLACE_WITH_DATABASE_NAME'
   OR DB_NAME() <> @ExpectedDatabase
BEGIN
    THROW 50001, 'Database khong khop. Huy migration.', 1;
END;

BEGIN TRY
    BEGIN TRANSACTION;

    -- =====================================================
    -- 1. KIEM TRA BANG PRODUCTS
    -- =====================================================

    IF OBJECT_ID(N'dbo.products', N'U') IS NULL
    BEGIN
        THROW 50002, 'Khong tim thay dbo.products.', 1;
    END;

    -- =====================================================
    -- 2. TAO PRODUCT_VARIANTS NEU CHUA TON TAI
    -- =====================================================

    IF OBJECT_ID(N'dbo.product_variants', N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.product_variants (
            id BIGINT IDENTITY(1,1) NOT NULL
                CONSTRAINT PK_product_variants PRIMARY KEY,

            product_id BIGINT NOT NULL,

            size NVARCHAR(30) NOT NULL,

            color NVARCHAR(50) NOT NULL,

            stock_quantity INT NOT NULL
                CONSTRAINT DF_product_variants_stock
                DEFAULT (0),

            active BIT NOT NULL
                CONSTRAINT DF_product_variants_active
                DEFAULT (1),

            created_at DATETIME2(6) NOT NULL
                CONSTRAINT DF_product_variants_created
                DEFAULT (SYSDATETIME()),

            updated_at DATETIME2(6) NULL
        );
    END;

    -- =====================================================
    -- 3. TAO PRODUCT_IMAGES NEU CHUA TON TAI
    -- =====================================================

    IF OBJECT_ID(N'dbo.product_images', N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.product_images (
            id BIGINT IDENTITY(1,1) NOT NULL
                CONSTRAINT PK_product_images PRIMARY KEY,

            product_id BIGINT NOT NULL,

            image_url VARCHAR(600) NOT NULL,

            color NVARCHAR(50) NULL,

            sort_order INT NOT NULL
                CONSTRAINT DF_product_images_sort
                DEFAULT (0),

            is_primary BIT NOT NULL
                CONSTRAINT DF_product_images_primary
                DEFAULT (0),

            created_at DATETIME2(6) NOT NULL
                CONSTRAINT DF_product_images_created
                DEFAULT (SYSDATETIME())
        );
    END;

    -- =====================================================
    -- 4. KIEM TRA CAU TRUC COT
    -- =====================================================

    IF EXISTS (
        SELECT 1
        FROM (
            VALUES
                (N'product_variants', N'id',
                 N'bigint', 8, 0, 1),

                (N'product_variants', N'product_id',
                 N'bigint', 8, 0, 0),

                (N'product_variants', N'size',
                 N'nvarchar', 60, 0, 0),

                (N'product_variants', N'color',
                 N'nvarchar', 100, 0, 0),

                (N'product_variants', N'stock_quantity',
                 N'int', 4, 0, 0),

                (N'product_variants', N'active',
                 N'bit', 1, 0, 0),

                (N'product_variants', N'created_at',
                 N'datetime2', 8, 0, 0),

                (N'product_variants', N'updated_at',
                 N'datetime2', 8, 1, 0),

                (N'product_images', N'id',
                 N'bigint', 8, 0, 1),

                (N'product_images', N'product_id',
                 N'bigint', 8, 0, 0),

                (N'product_images', N'image_url',
                 N'varchar', 600, 0, 0),

                (N'product_images', N'color',
                 N'nvarchar', 100, 1, 0),

                (N'product_images', N'sort_order',
                 N'int', 4, 0, 0),

                (N'product_images', N'is_primary',
                 N'bit', 1, 0, 0),

                (N'product_images', N'created_at',
                 N'datetime2', 8, 0, 0)

        ) AS expected (
            table_name,
            column_name,
            data_type,
            length_bytes,
            is_nullable,
            is_identity
        )
        WHERE NOT EXISTS (
            SELECT 1
            FROM sys.columns c
            JOIN sys.types t
                ON c.user_type_id = t.user_type_id
            WHERE c.object_id = OBJECT_ID(
                N'dbo.' + expected.table_name
            )
              AND c.name = expected.column_name
              AND t.name = expected.data_type
              AND c.max_length = expected.length_bytes
              AND c.is_nullable = expected.is_nullable
              AND c.is_identity = expected.is_identity
        )
    )
    BEGIN
        THROW 50003,
              'Cau truc Product Detail khong dung.',
              1;
    END;

    -- =====================================================
    -- 5. FOREIGN KEY: PRODUCT_VARIANTS -> PRODUCTS
    -- Kiem tra theo cau truc, khong theo ten Hibernate
    -- =====================================================

    IF NOT EXISTS (
        SELECT 1
        FROM sys.foreign_keys fk
        JOIN sys.foreign_key_columns fkc
            ON fk.object_id = fkc.constraint_object_id
        WHERE fk.parent_object_id =
              OBJECT_ID(N'dbo.product_variants')
          AND fk.referenced_object_id =
              OBJECT_ID(N'dbo.products')
          AND COL_NAME(
                fkc.parent_object_id,
                fkc.parent_column_id
              ) = N'product_id'
          AND COL_NAME(
                fkc.referenced_object_id,
                fkc.referenced_column_id
              ) = N'id'
          AND (
              SELECT COUNT(*)
              FROM sys.foreign_key_columns x
              WHERE x.constraint_object_id = fk.object_id
          ) = 1
    )
    BEGIN
        ALTER TABLE dbo.product_variants WITH CHECK
        ADD CONSTRAINT FK_product_variants_product
        FOREIGN KEY (product_id)
        REFERENCES dbo.products(id);
    END;

    -- =====================================================
    -- 6. FOREIGN KEY: PRODUCT_IMAGES -> PRODUCTS
    -- =====================================================

    IF NOT EXISTS (
        SELECT 1
        FROM sys.foreign_keys fk
        JOIN sys.foreign_key_columns fkc
            ON fk.object_id = fkc.constraint_object_id
        WHERE fk.parent_object_id =
              OBJECT_ID(N'dbo.product_images')
          AND fk.referenced_object_id =
              OBJECT_ID(N'dbo.products')
          AND COL_NAME(
                fkc.parent_object_id,
                fkc.parent_column_id
              ) = N'product_id'
          AND COL_NAME(
                fkc.referenced_object_id,
                fkc.referenced_column_id
              ) = N'id'
          AND (
              SELECT COUNT(*)
              FROM sys.foreign_key_columns x
              WHERE x.constraint_object_id = fk.object_id
          ) = 1
    )
    BEGIN
        ALTER TABLE dbo.product_images WITH CHECK
        ADD CONSTRAINT FK_product_images_product
        FOREIGN KEY (product_id)
        REFERENCES dbo.products(id);
    END;

    -- =====================================================
    -- 7. KHONG CHAP NHAN FOREIGN KEY BI VO HIEU HOA
    -- =====================================================

    IF EXISTS (
        SELECT 1
        FROM sys.foreign_keys fk
        WHERE fk.parent_object_id IN (
            OBJECT_ID(N'dbo.product_variants'),
            OBJECT_ID(N'dbo.product_images')
        )
          AND (
              fk.is_disabled = 1
              OR fk.is_not_trusted = 1
          )
    )
    BEGIN
        THROW 50004,
              'Co Foreign Key bi vo hieu hoa hoac chua trusted.',
              1;
    END;

    -- =====================================================
    -- 8. KIEM TRA TON KHO KHONG AM
    -- =====================================================

    IF EXISTS (
        SELECT 1
        FROM dbo.product_variants
        WHERE stock_quantity < 0
    )
    BEGIN
        THROW 50005,
              'Ton kho am. Khong the tao CHECK.',
              1;
    END;

    IF NOT EXISTS (
        SELECT 1
        FROM sys.check_constraints
        WHERE parent_object_id =
              OBJECT_ID(N'dbo.product_variants')
          AND name = N'CK_product_variants_stock'
    )
    BEGIN
        ALTER TABLE dbo.product_variants WITH CHECK
        ADD CONSTRAINT CK_product_variants_stock
        CHECK (stock_quantity >= 0);
    END;

    -- =====================================================
    -- 9. KIEM TRA BIEN THE TRUNG MAU + SIZE
    -- =====================================================

    IF EXISTS (
        SELECT 1
        FROM dbo.product_variants
        GROUP BY product_id, size, color
        HAVING COUNT(*) > 1
    )
    BEGIN
        THROW 50006,
              'Phat hien bien the trung mau va size.',
              1;
    END;

    -- =====================================================
    -- 10. UNIQUE INDEX
    -- Kiem tra theo BO COT, khong phu thuoc thu tu
    -- Da ho tro index Hibernate:
    -- uk_product_variant_size_color
    -- (product_id, size, color)
    -- =====================================================

    IF NOT EXISTS (
        SELECT 1
        FROM sys.indexes i
        WHERE i.object_id =
              OBJECT_ID(N'dbo.product_variants')
          AND i.is_unique = 1
          AND i.is_disabled = 0
          AND i.has_filter = 0

          AND (
              SELECT COUNT(*)
              FROM sys.index_columns ic
              WHERE ic.object_id = i.object_id
                AND ic.index_id = i.index_id
                AND ic.key_ordinal > 0
          ) = 3

          AND NOT EXISTS (
              SELECT 1
              FROM sys.index_columns ic
              JOIN sys.columns c
                  ON ic.object_id = c.object_id
                 AND ic.column_id = c.column_id
              WHERE ic.object_id = i.object_id
                AND ic.index_id = i.index_id
                AND ic.key_ordinal > 0
                AND c.name NOT IN (
                    N'product_id',
                    N'size',
                    N'color'
                )
          )
    )
    BEGIN
        CREATE UNIQUE INDEX
            UX_product_variants_product_size_color
        ON dbo.product_variants (
            product_id,
            size,
            color
        );
    END;

    -- =====================================================
    -- 11. INDEX CHO BANG ANH
    -- Neu da co index bat dau bang product_id thi giu
    -- nguyen, khong tao index trung chuc nang.
    -- =====================================================

    IF NOT EXISTS (
        SELECT 1
        FROM sys.indexes i
        JOIN sys.index_columns ic
            ON i.object_id = ic.object_id
           AND i.index_id = ic.index_id
        JOIN sys.columns c
            ON ic.object_id = c.object_id
           AND ic.column_id = c.column_id
        WHERE i.object_id =
              OBJECT_ID(N'dbo.product_images')
          AND i.is_disabled = 0
          AND i.is_hypothetical = 0
          AND ic.key_ordinal = 1
          AND c.name = N'product_id'
    )
    BEGIN
        CREATE INDEX IX_product_images_product_color_sort
        ON dbo.product_images (
            product_id,
            color,
            sort_order
        );
    END;

    -- =====================================================
    -- 12. HOAN THANH MIGRATION
    -- =====================================================

    COMMIT TRANSACTION;

    PRINT 'MIGRATION V002 PRODUCT DETAIL SUCCESS';

END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION;

    THROW;
END CATCH;
