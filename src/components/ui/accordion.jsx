import * as Primitive from "@radix-ui/react-accordion";
import { CaretDown } from "@phosphor-icons/react";

export const Accordion = Primitive.Root;
export const AccordionItem = Primitive.Item;

export function AccordionTrigger({ children }) {
  return (
    <Primitive.Header>
      <Primitive.Trigger className="faq-trigger">
        {children}<CaretDown weight="fill" aria-hidden="true" />
      </Primitive.Trigger>
    </Primitive.Header>
  );
}

export function AccordionContent({ children }) {
  return <Primitive.Content className="faq-content">{children}</Primitive.Content>;
}
