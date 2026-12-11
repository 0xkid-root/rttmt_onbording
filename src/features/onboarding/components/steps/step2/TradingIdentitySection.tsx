"use client";

import React from "react";
import { Briefcase } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Step2BusinessProfileData } from "../../../types";
import type { BusinessCategory, BusinessSubcategory } from "../../../business-profile/types";

interface TradingIdentitySectionProps {
  data: Step2BusinessProfileData;
  onUpdate: (updates: Partial<Step2BusinessProfileData>) => void;
  stepErrors: Record<string, string>;
  categories: BusinessCategory[];
  subcategories: BusinessSubcategory[];
  categoriesLoading: boolean;
  subcategoriesLoading: boolean;
  categoriesError?: string;
  subcategoriesError?: string;
}

export function TradingIdentitySection({
  data,
  onUpdate,
  stepErrors,
  categories,
  subcategories,
  categoriesLoading,
  subcategoriesLoading,
  categoriesError,
  subcategoriesError,
}: TradingIdentitySectionProps) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 sm:p-5 space-y-4">
      <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
        <Briefcase className="size-4 text-primary" />
        Trading Identity & Categorization
      </h3>

      <div className="space-y-1.5">
        <Label htmlFor="brandName">
          Business / Brand / Operating Name <span className="text-destructive">*</span>
        </Label>
        <Input
          id="brandName"
          value={data.brandName}
          onChange={(e) => onUpdate({ brandName: e.target.value })}
          placeholder="e.g. RTTMT Pay, SwiftCart, NexaCloud"
          aria-invalid={Boolean(stepErrors["brandName"])}
          aria-describedby={stepErrors["brandName"] ? "brandName-error" : undefined}
        />
        {stepErrors["brandName"] && (
          <p id="brandName-error" className="text-xs font-medium text-destructive" role="alert">
            {stepErrors["brandName"]}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Category */}
        <div className="space-y-1.5">
          <Label htmlFor="businessCategory">
            Business Category <span className="text-destructive">*</span>
          </Label>
          <Select
            value={data.businessCategory}
            onValueChange={(val) => {
              onUpdate({
                businessCategory: val || "",
                subCategory: "",
              });
            }}
          >
            <SelectTrigger
              id="businessCategory"
              className="w-full"
              disabled={categoriesLoading}
              aria-invalid={Boolean(stepErrors["businessCategory"])}
              aria-describedby={
                stepErrors["businessCategory"] ? "businessCategory-error" : undefined
              }
            >
              <SelectValue placeholder="Select primary industry" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat) => (
                <SelectItem key={cat.code} value={cat.code}>
                  {cat.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {categoriesLoading && (
            <p className="text-xs text-muted-foreground">Loading business categories...</p>
          )}
          {categoriesError && (
            <p className="text-xs font-medium text-destructive" role="alert">{categoriesError}</p>
          )}
          {!categoriesLoading && !categoriesError && categories.length === 0 && (
            <p className="text-xs text-muted-foreground">No business categories available.</p>
          )}
          {stepErrors["businessCategory"] && (
            <p id="businessCategory-error" className="text-xs font-medium text-destructive" role="alert">
              {stepErrors["businessCategory"]}
            </p>
          )}
        </div>

        {/* Subcategory */}
        <div className="space-y-1.5">
          <Label htmlFor="subCategory">
            Industry Subcategory <span className="text-destructive">*</span>
          </Label>
          <Select
            value={data.subCategory}
            onValueChange={(val) => onUpdate({ subCategory: val || "" })}
            disabled={!data.businessCategory || subcategoriesLoading}
          >
            <SelectTrigger
              id="subCategory"
              className="w-full"
              aria-invalid={Boolean(stepErrors["subCategory"])}
              aria-describedby={stepErrors["subCategory"] ? "subCategory-error" : undefined}
            >
              <SelectValue
                placeholder={
                  subcategoriesLoading
                    ? "Loading subcategories..."
                    : data.businessCategory
                      ? "Select subcategory / MCC"
                      : "Select category first"
                }
              />
            </SelectTrigger>
            <SelectContent>
              {subcategories.map((sub) => (
                <SelectItem key={sub.value} value={sub.value}>
                  {sub.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {subcategoriesLoading && data.businessCategory && (
            <p className="text-xs text-muted-foreground">Loading subcategories...</p>
          )}
          {subcategoriesError && (
            <p className="text-xs font-medium text-destructive" role="alert">{subcategoriesError}</p>
          )}
          {!subcategoriesLoading && data.businessCategory && !subcategoriesError && subcategories.length === 0 && (
            <p className="text-xs text-muted-foreground">No subcategories available.</p>
          )}
          {stepErrors["subCategory"] && (
            <p id="subCategory-error" className="text-xs font-medium text-destructive" role="alert">
              {stepErrors["subCategory"]}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

