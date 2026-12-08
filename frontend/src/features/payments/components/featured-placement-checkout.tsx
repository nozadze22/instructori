"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Loader2, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  fetchPaymentOffer,
  startCheckout,
} from "@/features/payments/api/payments";

const FEATURED_SLUG = "featured_placement";

export function FeaturedPlacementCheckout() {
  const offer = useQuery({
    queryKey: ["payments", "offer", FEATURED_SLUG],
    queryFn: () => fetchPaymentOffer(FEATURED_SLUG),
  });

  const checkout = useMutation({
    mutationFn: () => startCheckout(FEATURED_SLUG),
    onSuccess: (data) => {
      window.location.href = data.redirectUrl;
    },
  });

  if (offer.isLoading) {
    return null;
  }

  if (offer.isError || !offer.data) {
    return null;
  }

  const { finalPriceGel, hasAccess } = offer.data;

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Sparkles className="size-5 text-primary" aria-hidden />
          მთავარ გვერდზე გამოჩენა
        </CardTitle>
        <CardDescription>
          გადახდის შემდეგ პროფილი featured სიაში ჩნდება მოქმედი პერიოდის განმავლობაში.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-2xl font-semibold tabular-nums">
          ₾{finalPriceGel}
        </p>
        {hasAccess ? (
          <p className="text-sm font-medium text-primary">აქტიური პაკეტი გაქვს</p>
        ) : (
          <Button
            type="button"
            disabled={checkout.isPending}
            onClick={() => checkout.mutate()}
          >
            {checkout.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : null}
            გადახდა ბანკის გვერდზე
          </Button>
        )}
        {checkout.isError ? (
          <p className="w-full text-sm text-destructive">
            {checkout.error instanceof Error
              ? checkout.error.message
              : "გადახდის დაწყება ვერ მოხერხდა"}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}