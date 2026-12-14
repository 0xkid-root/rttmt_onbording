"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { OnboardingFormData, StepKey, ApplicationSubmissionRecord, BusinessEntityType } from "../types";
import { DEFAULT_ONBOARDING_FORM_DATA, SAMPLE_DEMO_FORM_DATA } from "../mocks/initialData";
import { stepSchemas } from "../schemas";
import {
  saveDraftToStorage,
  loadDraftFromStorage,
  clearDraftFromStorage,
  submitApplication,
} from "../services/storageService";
import { updateStoredOnboardingProgress } from "../services/sessionStorage";
import { useCreateOnboardingApplication, useIssueOnboardingToken } from "../account-verification/hooks/useAccountVerification";
import { useSaveBusinessProfile } from "../business-profile/hooks/useBusinessProfile";
import { useSaveCompanyDetails } from "../company-details/hooks/useCompanyDetails";
import { useSaveBusinessAddress } from "../business-address/hooks/useBusinessAddress";
import { validateAndNormalizeWebUrl } from "../utils/formatters";
import { getApiErrorMessage } from "@/api/axiosInstance";
import { store } from "@/store";
import { useAppDispatch } from "@/store/hooks";
import { setApplicationProgress } from "@/store/slices/onboardingSlice";
import { isStep6Completed } from "../kyb/services/kybService";
import { useStep6Review } from "../kyb/hooks/useKybIntegration";
import { isSettlementSubmissionInFlight, isStep7CompletionAvailable, isStep7Completed } from "../settlement-account/services/settlementAccountService";
import { useSettlementAccountReview } from "../settlement-account/hooks/useSettlementAccount";

export interface WizardHookReturn {
  currentStep: number;
  totalSteps: number;
  formData: OnboardingFormData;
  completedSteps: Set<number>;
  isSubmitting: boolean;
  stepErrors: Record<string, string>;
  isLoaded: boolean;
  updateStepData: <K extends StepKey>(
    stepKey: K,
    data: Partial<OnboardingFormData[K]>
  ) => void;
  goToStep: (step: number) => void;
  nextStep: () => boolean | Promise<boolean>;
  prevStep: () => void;
  saveDraft: () => void;
  loadDemoData: () => void;
  resetDraft: () => void;
  submit: () => Promise<ApplicationSubmissionRecord | null>;
  validateCurrentStep: () => boolean;
  validateStep: (stepNumber: number) => { isValid: boolean; errors: Record<string, string> };
}

export function useOnboardingWizard(): WizardHookReturn {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [formData, setFormData] = useState<OnboardingFormData>(DEFAULT_ONBOARDING_FORM_DATA);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const isSubmittingRef = useRef<boolean>(false);
  const [stepErrors, setStepErrors] = useState<Record<string, string>>({});
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const step1SubmissionRef = useRef(false);
  const step2SubmissionRef = useRef(false);
  const step3SubmissionRef = useRef(false);
  const step4SubmissionRef = useRef(false);
  const step6ProgressRef = useRef(false);
  const step7ProgressRef = useRef(false);
  const dispatch = useAppDispatch();
  const step6Review = useStep6Review();
  const step7Review = useSettlementAccountReview();

  const issueOnboardingToken = useIssueOnboardingToken();
  const createOnboardingApplication = useCreateOnboardingApplication();
  const saveBusinessProfile = useSaveBusinessProfile();
  const saveCompanyDetails = useSaveCompanyDetails();
  const saveBusinessAddress = useSaveBusinessAddress();

  // Initialize draft from localStorage if present
  useEffect(() => {
    const timer = setTimeout(() => {
      const saved = loadDraftFromStorage();
      if (saved) {
        setFormData(saved.formData);
        setCurrentStep(saved.currentStep || 1);
        toast.info("Resumed from your saved onboarding draft", {
          description: "Your previous progress has been restored.",
        });
      }
      setIsLoaded(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Update specific step slice
  const updateStepData = useCallback(
    <K extends StepKey>(stepKey: K, data: Partial<OnboardingFormData[K]>) => {
      setFormData((prev) => {
        const next = {
          ...prev,
          [stepKey]: {
            ...prev[stepKey],
            ...data,
          },
        };
        // Auto-sync entityType and GST status changes from Step 3 to Step 6 with invalidation
        if (stepKey === "step3") {
          const s3Data = data as Partial<OnboardingFormData["step3"]>;
          if ("entityType" in s3Data && typeof s3Data.entityType === "string" && prev.step3.entityType !== s3Data.entityType) {
            next.step6.entityType = s3Data.entityType as BusinessEntityType;
            next.step6.isKybVerified = false;
            next.step6.kybVerificationStatus = "NOT_STARTED";
            next.step6.kybVerificationNotes = undefined;
          }

          if ("gstin" in s3Data || "hasNoGstDeclaration" in s3Data) {
            const hasGst = Boolean(
              ("gstin" in s3Data ? s3Data.gstin : prev.step3.gstin) &&
              !("hasNoGstDeclaration" in s3Data ? s3Data.hasNoGstDeclaration : prev.step3.hasNoGstDeclaration)
            );
            const isExempt = Boolean(
              "hasNoGstDeclaration" in s3Data ? s3Data.hasNoGstDeclaration : prev.step3.hasNoGstDeclaration
            );
            if (next.step6.hasGstRegistration !== hasGst || next.step6.isGstExempt !== isExempt) {
              next.step6.hasGstRegistration = hasGst;
              next.step6.isGstExempt = isExempt;
              next.step6.isKybVerified = false;
              next.step6.kybVerificationStatus = "NOT_STARTED";
              next.step6.kybVerificationNotes = undefined;
            }
          }
        }
        return next;
      });

      // Clear any previous error when user edits
      setStepErrors({});
    },
    []
  );

  // Validate a specific step against its Zod schema
  const validateStep = useCallback(
    (stepNumber: number) => {
      if (stepNumber === 7) {
        const complete = !step7Review.isError && isStep7CompletionAvailable(
          step7Review.data,
          isSettlementSubmissionInFlight()
        );
        return {
          isValid: complete,
          errors: complete ? {} : { isBankVerified: "Complete Penny Drop verification to finish Step 7" },
        };
      }
      const stepKey = `step${stepNumber}` as StepKey;
      const schema = stepSchemas[stepKey];
      const data = formData[stepKey];

      const result = schema.safeParse(data);
      if (result.success) {
        return { isValid: true, errors: {} };
      }

      const formattedErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const path = issue.path.join(".");
        if (!formattedErrors[path]) {
          formattedErrors[path] = issue.message;
        }
      });

      return { isValid: false, errors: formattedErrors };
    },
    [formData, step7Review.data, step7Review.isError]
  );

  // Validate active step
  const validateCurrentStep = useCallback(() => {
    const { isValid, errors } = validateStep(currentStep);
    setStepErrors(errors);

    if (!isValid) {
      const firstError = Object.values(errors)[0] || "Please fill in all required fields";
      toast.error("Form validation issue", {
        description: firstError,
      });
    }

    return isValid;
  }, [currentStep, validateStep]);

  // Compute set of all currently valid/completed steps
  const completedSteps = useMemo(() => {
    const set = new Set<number>();
    for (let i = 1; i <= 9; i++) {
      if (i === 6 || i === 7) continue;
      if (validateStep(i).isValid) {
        set.add(i);
      }
    }
    if (isStep6Completed(step6Review.data)) set.add(6);
    if (isStep7CompletionAvailable(step7Review.data, isSettlementSubmissionInFlight())) set.add(7);
    return set;
  }, [step6Review.data, step7Review.data, validateStep]);

  // Navigate to specific step with sequential validation of intermediate steps
  const goToStep = useCallback(
    async (step: number) => {
      if (step < 1 || step > 9) return;

      // Allow navigating backward freely
      if (step < currentStep) {
        setStepErrors({});
        setCurrentStep(step);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      // If jumping ahead, validate all intermediate steps between currentStep and step - 1
      for (let i = currentStep; i < step; i++) {
        if (i === 6) {
          const result = await step6Review.refetch();
          if (!isStep6Completed(result.data)) {
            setCurrentStep(6);
            toast.error("Step 6 is not complete on the backend yet.", {
              description: "Finish the required KYB documents and ownership declaration, then retry.",
            });
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
          }
          continue;
        }
        if (i === 7) {
          if (isSettlementSubmissionInFlight()) {
            setCurrentStep(7);
            toast.info("Please wait for Penny Drop verification to finish before continuing.");
            return;
          }
          const result = await step7Review.refetch();
          if (result.isError || !isStep7Completed(result.data)) {
            setCurrentStep(7);
            toast.error("Step 7 is not complete on the backend yet.", {
              description: "Save the settlement account and complete Penny Drop verification before continuing.",
            });
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
          }
          continue;
        }
        const { isValid, errors } = validateStep(i);
        if (!isValid) {
          setCurrentStep(i);
          setStepErrors(errors);
          const firstError = Object.values(errors)[0] || "Please fill in all required fields";
          toast.error(`Step ${i} requires attention before proceeding.`, {
            description: firstError,
          });
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
      }

      setStepErrors({});
      setCurrentStep(step);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [currentStep, step6Review, step7Review, validateStep]
  );

  // Next step
  const nextStep = useCallback(async () => {
    if (currentStep === 6) {
      if (step6ProgressRef.current || isSubmitting) return false;
      step6ProgressRef.current = true;
      setIsSubmitting(true);
      try {
        const result = await step6Review.refetch();
        if (!isStep6Completed(result.data)) {
          toast.error("Step 6 is not complete on the backend yet.", {
            description: "Finish the required KYB documents and ownership declaration, then retry.",
          });
          return false;
        }
        setCurrentStep(7);
        setStepErrors({});
        saveDraftToStorage(formData, 7);
        if (typeof result.data?.currentStage === "number") {
          dispatch(setApplicationProgress({ currentStage: result.data.currentStage, currentStep: 7 }));
          updateStoredOnboardingProgress(result.data.currentStage, 7);
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
        return true;
      } catch (error) {
        toast.error("Unable to confirm Step 6 progress.", { description: getApiErrorMessage(error) });
        return false;
      } finally {
        step6ProgressRef.current = false;
        setIsSubmitting(false);
      }
    }

    if (currentStep === 7) {
      if (isSettlementSubmissionInFlight()) {
        toast.info("Please wait for Penny Drop verification to finish before continuing.");
        return false;
      }
      if (step7ProgressRef.current || isSubmitting) return false;
      step7ProgressRef.current = true;
      setIsSubmitting(true);
      try {
        const result = await step7Review.refetch();
        if (result.isError || !isStep7Completed(result.data)) {
          toast.error("Step 7 is not complete on the backend yet.", {
            description: "Save the settlement account and complete Penny Drop verification before continuing.",
          });
          return false;
        }
        setCurrentStep(8);
        setStepErrors({});
        saveDraftToStorage(formData, 8);
        if (typeof result.data?.currentStage === "number") {
          dispatch(setApplicationProgress({ currentStage: result.data.currentStage, currentStep: 8 }));
          updateStoredOnboardingProgress(result.data.currentStage, 8);
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
        return true;
      } catch (error) {
        toast.error("Unable to confirm Step 7 progress.", { description: getApiErrorMessage(error) });
        return false;
      } finally {
        step7ProgressRef.current = false;
        setIsSubmitting(false);
      }
    }

    if (!validateCurrentStep()) return false;

    if (currentStep === 1) {
      if (step1SubmissionRef.current) return false;
      step1SubmissionRef.current = true;
      setIsSubmitting(true);

      try {
        let auth = store.getState().auth;
        if (!auth.accessToken) {
          await issueOnboardingToken.mutateAsync();
          auth = store.getState().auth;
        }

        if (!auth.accessToken) {
          throw new Error("The onboarding token is missing or expired.");
        }

        const application = await createOnboardingApplication.mutateAsync({
          email: formData.step1.email,
          mobileNumber: formData.step1.phone,
        });

        toast.success("Account verification completed", {
          description: `Application ${application.onboardingReference} is ready for Step 2.`,
        });

        setCurrentStep(application.currentStep);
        setStepErrors({});
        saveDraftToStorage(formData, application.currentStep);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return true;
      } catch (error) {
        toast.error("Unable to complete Account Verification", {
          description: getApiErrorMessage(error),
        });
        return false;
      } finally {
        step1SubmissionRef.current = false;
        setIsSubmitting(false);
      }
    }

    if (currentStep === 2) {
      if (step2SubmissionRef.current || saveBusinessProfile.isPending) return false;
      step2SubmissionRef.current = true;
      setIsSubmitting(true);

      try {
        const averageTransactionValue =
          typeof formData.step2.averageTransactionValue === "string"
            ? Number(formData.step2.averageTransactionValue)
            : formData.step2.averageTransactionValue;
        const website = validateAndNormalizeWebUrl(formData.step2.websiteUrl);
        const mobileAppUrl = formData.step2.mobileAppUrl?.trim() || "";
        const mobileApp = mobileAppUrl
          ? validateAndNormalizeWebUrl(mobileAppUrl)
          : null;

        if (!website.isValid) {
          throw new Error("Enter a valid business website URL.");
        }
        if (mobileApp && !mobileApp.isValid) {
          throw new Error("Enter a valid mobile app URL.");
        }

        await saveBusinessProfile.mutateAsync({
          brandName: formData.step2.brandName.trim(),
          businessCategory: formData.step2.businessCategory,
          subCategory: formData.step2.subCategory,
          websiteUrl: website.normalizedUrl,
          mobileAppUrl: mobileApp?.normalizedUrl || null,
          businessDescription: (formData.step2.businessDescription ?? "").trim(),
          expectedMonthlyVolume: formData.step2.expectedMonthlyVolume,
          averageTransactionValue,
        });

        dispatch(setApplicationProgress({ currentStage: 2, currentStep: 3 }));
        updateStoredOnboardingProgress(2, 3);
        setCurrentStep(3);
        setStepErrors({});
        saveDraftToStorage({
          ...formData,
          step2: {
            ...formData.step2,
            websiteUrl: website.normalizedUrl,
            mobileAppUrl: mobileApp?.normalizedUrl || "",
            averageTransactionValue,
          },
        }, 3);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return true;
      } catch (error) {
        if (!(error instanceof Error) || error.message === "Enter a valid business website URL." || error.message === "Enter a valid mobile app URL.") {
          toast.error("Unable to save Business Profile", {
            description: getApiErrorMessage(error),
          });
        }
        return false;
      } finally {
        step2SubmissionRef.current = false;
        setIsSubmitting(false);
      }
    }

    if (currentStep === 3) {
      if (step3SubmissionRef.current || saveCompanyDetails.isPending) return false;

      const gstin = (formData.step3.gstin || "").trim().toUpperCase();
      if (gstin) {
        if (
          formData.step3.gstinVerificationStatus !== "VERIFIED" ||
          formData.step3.verifiedGstin !== gstin
        ) {
          toast.error("Verify GSTIN before saving", {
            description: "The GSTIN entered must match the successfully verified GSTIN.",
          });
          return false;
        }
      }

      step3SubmissionRef.current = true;
      setIsSubmitting(true);
      try {
        await saveCompanyDetails.mutateAsync({
          entityType: formData.step3.entityType,
          cinNumber: formData.step3.registrationNumber?.trim() || "",
          legalEntityName: formData.step3.legalEntityName.trim(),
          incorporationDate: formData.step3.incorporationDate,
          companyPan: formData.step3.panNumber.trim().toUpperCase(),
          gstin,
        });

        dispatch(setApplicationProgress({ currentStage: 3, currentStep: 4 }));
        updateStoredOnboardingProgress(3, 4);
        setCurrentStep(4);
        setStepErrors({});
        saveDraftToStorage(formData, 4);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return true;
      } catch {
        return false;
      } finally {
        step3SubmissionRef.current = false;
        setIsSubmitting(false);
      }
    }

    if (currentStep === 4) {
      if (step4SubmissionRef.current || saveBusinessAddress.isPending) return false;

      step4SubmissionRef.current = true;
      setIsSubmitting(true);
      try {
        const registeredAddress = {
          line1: formData.step4.registeredAddress.line1.trim(),
          line2: (formData.step4.registeredAddress.line2 || "").trim(),
          landmark: (formData.step4.registeredAddress.landmark || "").trim(),
          city: formData.step4.registeredAddress.city.trim(),
          state: formData.step4.registeredAddress.state.trim(),
          postalCode: formData.step4.registeredAddress.postalCode.trim(),
        };
        const operatingAddress = formData.step4.isOperatingAddressSame
          ? null
          : {
              line1: (formData.step4.operatingAddress?.line1 || "").trim(),
              line2: (formData.step4.operatingAddress?.line2 || "").trim(),
              landmark: (formData.step4.operatingAddress?.landmark || "").trim(),
              city: (formData.step4.operatingAddress?.city || "").trim(),
              state: (formData.step4.operatingAddress?.state || "").trim(),
              postalCode: (formData.step4.operatingAddress?.postalCode || "").trim(),
            };

        const saved = await saveBusinessAddress.mutateAsync({
          registeredAddress,
          operatingAddress,
          isOperatingAddressSame: formData.step4.isOperatingAddressSame,
        });

        const responseRegistered = saved.registeredAddress || registeredAddress;
        const responseOperating = saved.operatingAddress;
        const updatedStep4 = {
          registeredAddress: {
            ...registeredAddress,
            country: "India",
          },
          isOperatingAddressSame: saved.isOperatingAddressSame,
          operatingAddress:
            responseOperating && !saved.isOperatingAddressSame
              ? { ...responseOperating, country: "India" }
              : saved.isOperatingAddressSame
                ? {
                    ...responseRegistered,
                    country: "India",
                  }
                : undefined,
        };
        updateStepData("step4", updatedStep4);

        dispatch(setApplicationProgress({ currentStage: 4, currentStep: 5 }));
        updateStoredOnboardingProgress(4, 5);
        setCurrentStep(5);
        setStepErrors({});
        saveDraftToStorage({
          ...formData,
          step4: {
            ...formData.step4,
            ...updatedStep4,
          },
        }, 5);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return true;
      } catch {
        return false;
      } finally {
        step4SubmissionRef.current = false;
        setIsSubmitting(false);
      }
    }

    if (currentStep < 9) {
      const next = currentStep + 1;
      setCurrentStep(next);
      setStepErrors({});
      saveDraftToStorage(formData, next);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return true;
    }

    return true;
  }, [currentStep, formData, isSubmitting, step6Review, step7Review, validateCurrentStep, updateStepData, issueOnboardingToken, createOnboardingApplication, saveBusinessProfile, saveCompanyDetails, saveBusinessAddress, dispatch]);

  // Previous step
  const prevStep = useCallback(() => {
    if (currentStep > 1) {
      const prev = currentStep - 1;
      setCurrentStep(prev);
      setStepErrors({});
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [currentStep]);

  // Save draft
  const saveDraft = useCallback(() => {
    saveDraftToStorage(formData, currentStep);
    toast.success("Draft Saved", {
      description: "Your progress is saved securely in your browser session.",
    });
  }, [formData, currentStep]);

  // Load demo data
  const loadDemoData = useCallback(() => {
    setFormData(SAMPLE_DEMO_FORM_DATA);
    setStepErrors({});
    saveDraftToStorage(SAMPLE_DEMO_FORM_DATA, currentStep);
    toast.success("Demo Data Loaded", {
      description: "Sample merchant details populated for testing.",
    });
  }, [currentStep]);

  // Reset draft
  const resetDraft = useCallback(() => {
    clearDraftFromStorage();
    setFormData(DEFAULT_ONBOARDING_FORM_DATA);
    setCurrentStep(1);
    setStepErrors({});
    toast.info("Draft Cleared", {
      description: "Started fresh onboarding application.",
    });
  }, []);

  // Submit complete application with in-flight duplicate guard
  const submit = useCallback(async (): Promise<ApplicationSubmissionRecord | null> => {
    if (isSubmittingRef.current) {
      return null;
    }
    isSubmittingRef.current = true;

    // Validate Step 9
    const step9Result = validateStep(9);
    if (!step9Result.isValid) {
      isSubmittingRef.current = false;
      setStepErrors(step9Result.errors);
      toast.error("Please agree to the statutory declarations before submitting.");
      return null;
    }

    // Verify all steps are valid
    for (let i = 1; i <= 8; i++) {
      const res = validateStep(i);
      if (!res.isValid) {
        isSubmittingRef.current = false;
        toast.error(`Step ${i} requires attention before submission.`, {
          description: Object.values(res.errors)[0],
        });
        setCurrentStep(i);
        setStepErrors(res.errors);
        return null;
      }
    }

    setIsSubmitting(true);
    try {
      const submission = await submitApplication(formData);
      toast.success("Application Submitted Successfully!", {
        description: `Reference ID: ${submission.referenceId}`,
      });
      router.push("/onboarding/status");
      return submission;
    } catch (err) {
      console.error("Submission failed:", err);
      toast.error("Submission failed. Please retry.");
      return null;
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [formData, router, validateStep]);

  return {
    currentStep,
    totalSteps: 9,
    formData,
    completedSteps,
    isSubmitting,
    stepErrors,
    isLoaded,
    updateStepData,
    goToStep,
    nextStep,
    prevStep,
    saveDraft,
    loadDemoData,
    resetDraft,
    submit,
    validateCurrentStep,
    validateStep,
  };
}
