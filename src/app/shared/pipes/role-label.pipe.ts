import { Pipe, PipeTransform } from '@angular/core';
import { getRoleLabel } from '@core/constants/constants';

@Pipe({
  name: 'roleLabel',
  standalone: true,
  pure: true
})
export class RoleLabelPipe implements PipeTransform {
  transform(role: string): string {
    return getRoleLabel(role);
  }
}
