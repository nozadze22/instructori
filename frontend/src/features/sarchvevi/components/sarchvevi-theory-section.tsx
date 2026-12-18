"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, BookOpenCheck, Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";

/** თეორიის გვერდზე — ბილეთებსა და გამოცდაზე ბმულები (საჯარო API `/quizzes`-ზე). */
export function SarchveviTheorySection() {
  return (
    <section className="space-y-6" aria-labelledby="theory-actions-heading">
      <div className="space-y-2">
        <h2
          id="theory-actions-heading"
          className="text-2xl font-extrabold tracking-tight md:text-3xl"
        >
          რა გინდა შემდეგ?
        </h2>
        <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
          ვიდეოს შემდეგ გადადი ბილეთებზე სწავლისთვის ან სცადე გამოცდის სიმულაცია.
          სწავლის მასალა უფასოა — შესვლა მხოლოდ გამოცდისთვის გჭირდება.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-primary/15">
          <CardHeader className="space-y-2">
            <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.16em] text-primary uppercase">
              <BookOpenCheck className="size-3.5" />
              ბილეთები
            </p>
            <h3 className="text-lg font-bold">თეორიის ბილეთები</h3>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            ნახე კითხვები და სწორი პასუხები თითო ბილეთზე — მომზადება გამოცდამდე.
          </CardContent>
          <CardFooter>
            <Button
              className="w-full"
              nativeButton={false}
              render={<Link href="/quizzes" />}
            >
              ბილეთების კატალოგი
              <ArrowRight className="size-4" />
            </Button>
          </CardFooter>
        </Card>

        <Card className="border-sky-500/20 bg-sky-500/5">
          <CardHeader className="space-y-2">
            <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.16em] text-sky-700 uppercase dark:text-sky-300">
              <Play className="size-3.5" />
              გამოცდა
            </p>
            <h3 className="text-lg font-bold">გამოცდის სიმულაცია</h3>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            რეგისტრაციის შემდეგ — შემთხვევითი კითხვები, ტაიმერი და ოფიციალურის მსგავსი
            შეფასება.
          </CardContent>
          <CardFooter>
            <Button
              variant="outline"
              className="w-full"
              nativeButton={false}
              render={<Link href="/quizzes#exam" />}
            >
              <BookOpen className="size-4" />
              გამოცდის გვერდზე
            </Button>
          </CardFooter>
        </Card>
      </div>
    </section>
  );
}