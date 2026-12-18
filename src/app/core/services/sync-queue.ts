import { Observable, Subject, concatMap, map } from 'rxjs';
import { ApiResponse } from '../models';

interface Op<T> { owner: number; run: () => Observable<ApiResponse<T>> }

export class SyncQueue<T> {
  private pending = 0;
  private readonly ops = new Subject<Op<T>>();

  constructor(onAnswer: (res: ApiResponse<T>, owner: number, settled: boolean) => void) {
    this.ops
      .pipe(concatMap(op => op.run().pipe(map(res => ({ op, res })))))
      .subscribe(({ op, res }) => {
        this.pending--;
        onAnswer(res, op.owner, this.pending === 0);
      });
  }

  get busy(): boolean {
    return this.pending > 0;
  }

  push(owner: number, run: () => Observable<ApiResponse<T>>): void {
    this.pending++;
    this.ops.next({ owner, run });
  }
}
