CREATE TABLE "RevokedRefreshToken" (
    "jti" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RevokedRefreshToken_pkey" PRIMARY KEY ("jti")
);
