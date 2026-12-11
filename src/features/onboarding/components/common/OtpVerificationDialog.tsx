"use client";

import React, { useState, useEffect } from "react";
import { ShieldCheck, RefreshCw, AlertCircle, CheckCircle2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getApiErrorMessage } from "@/api/axiosInstance";
import {
  useSendEmailOtp,
  useSendMobileOtp,
  useVerifyEmailOtp,
  useVerifyMobileOtp,
} from "../../account-verification/hooks/useAccountVerification";

interface OtpVerificationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  type: "EMAIL" | "MOBILE";
  target: string;
  onSuccess: () => void;
}

export function OtpVerificationDialog({
  isOpen,
  onClose,
  type,
  target,
  onSuccess,
}: OtpVerificationDialogProps) {
  const [otp, setOtp] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const sendEmailOtp = useSendEmailOtp();
  const verifyEmailOtpMutation = useVerifyEmailOtp();
  const sendMobileOtp = useSendMobileOtp();
  const verifyMobileOtpMutation = useVerifyMobileOtp();
  const isVerifying = verifyEmailOtpMutation.isPending || verifyMobileOtpMutation.isPending;

  useEffect(() => {
    if (!isOpen || resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((value) => (value > 0 ? value - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, resendCooldown]);

  const handleVerify = async () => {
    if (otp.length < 6) {
      setErrorMessage("Please enter all 6 digits of the OTP code.");
      return;
    }

    setErrorMessage(null);

    try {
      const result =
        type === "EMAIL"
          ? await verifyEmailOtpMutation.mutateAsync(otp)
          : await verifyMobileOtpMutation.mutateAsync(otp);

      if (result.verified) {
        onSuccess();
        setOtp("");
        onClose();
      } else {
        setErrorMessage(result.message);
      }
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    }
  };

  const handleClose = () => {
    setOtp("");
    setErrorMessage(null);
    setResendCooldown(0);
    onClose();
  };

  const handleResend = async () => {
    setOtp("");
    setErrorMessage(null);
    setResendCooldown(60);

    try {
      if (type === "EMAIL") {
        await sendEmailOtp.mutateAsync(target);
      } else {
        await sendMobileOtp.mutateAsync(target.replace(/\D/g, "").slice(-10));
      }
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-left">
          <div className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary mb-2">
            <ShieldCheck className="size-6" />
          </div>
          <DialogTitle className="text-lg font-bold text-foreground">
            Verify {type === "EMAIL" ? "Official Company Email" : "Mobile Number"}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Enter the 6-digit verification code sent to{" "}
            {type === "EMAIL" ? "your official company email " : "your mobile number "}
            <span className="font-semibold text-foreground">{target}</span>.
          </DialogDescription>
        </DialogHeader>

        {/* OTP Input */}
        <div className="space-y-3 py-2">
          <div className="flex justify-center">
            <Input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9]/g, "").slice(0, 6);
                setOtp(val);
                setErrorMessage(null);
              }}
              placeholder="• • • • • •"
              className="h-12 w-48 text-center font-mono text-2xl tracking-[0.5em] font-semibold"
              autoFocus
            />
          </div>

          {errorMessage && (
            <div className="flex items-center justify-center gap-1.5 text-xs text-destructive font-medium">
              <AlertCircle className="size-3.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="text-center text-xs text-muted-foreground">
            {resendCooldown > 0 ? (
              <span>
                Resend OTP Code in{" "}
                <span className="font-semibold text-foreground">
                  {Math.floor(resendCooldown / 60)}:
                  {String(resendCooldown % 60).padStart(2, "0")}
                </span>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                className="text-primary hover:underline font-medium"
              >
                Resend OTP Code
              </button>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="ghost" onClick={handleClose} disabled={isVerifying}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleVerify}
            disabled={otp.length < 6 || isVerifying}
            className="font-medium"
          >
            {isVerifying ? (
              <>
                <RefreshCw className="mr-2 size-4 animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 size-4" />
                Verify & Continue
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
