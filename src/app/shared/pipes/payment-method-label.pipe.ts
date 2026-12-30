import { Pipe, PipeTransform } from '@angular/core';
import { getPaymentMethodLabel } from '@core/constants/constants';

@Pipe({
  name: 'paymentMethodLabel',
  standalone: true,
  pure: true
})
export class PaymentMethodLabelPipe implements PipeTransform {
  transform(method?: string): string {
    return getPaymentMethodLabel(method);
  }
}
