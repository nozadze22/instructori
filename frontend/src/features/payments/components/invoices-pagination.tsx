"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function InvoicesPagination({
  page,
  totalPages,
  total,
  pageSize,
  pageSizeOptions,
  totalItemLabel = "ინვოისი",
  onPageChange,
  onPageSizeChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize?: number;
  pageSizeOptions?: readonly number[];
  totalItemLabel?: string;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}) {
  if (total <= 0) return null;

  return (
    <div className="flex flex-col items-center gap-3 pt-2 sm:flex-row sm:justify-between">
      <p className="text-sm text-muted-foreground">
        სულ <span className="font-semibold text-foreground">{total}</span>{" "}
        {totalItemLabel}
        {totalPages > 1 ? (
          <>
            {" "}
            · გვერდი{" "}
            <span className="font-semibold text-foreground">
              {page}/{totalPages}
            </span>
          </>
        ) : null}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {pageSize != null &&
        pageSizeOptions != null &&
        pageSizeOptions.length > 0 &&
        onPageSizeChange ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="whitespace-nowrap">გვერდზე</span>
            <Select
              value={String(pageSize)}
              onValueChange={(value) => {
                if (!value) return;
                const next = Number.parseInt(value, 10);
                if (Number.isFinite(next)) onPageSizeChange(next);
              }}
            >
              <SelectTrigger className="h-9 w-[4.5rem] rounded-lg">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {pageSizeOptions.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        {totalPages > 1 ? (
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="cursor-pointer rounded-lg"
                  disabled={page <= 1}
                  onClick={() => onPageChange(Math.max(1, page - 1))}
                >
                  <ChevronLeft className="size-4" aria-hidden />
                  წინა
                </Button>
              </PaginationItem>
              <PaginationItem>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="cursor-pointer rounded-lg"
                  disabled={page >= totalPages}
                  onClick={() => onPageChange(Math.min(totalPages, page + 1))}
                >
                  შემდეგი
                  <ChevronRight className="size-4" aria-hidden />
                </Button>
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        ) : null}
      </div>
    </div>
  );
}