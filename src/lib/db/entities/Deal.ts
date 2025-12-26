import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from "typeorm";

@Entity()
export class Deal {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column()
  @Index()
  source!: string; // AppSumo, DealNews, YesStyle

  @Column()
  title!: string;

  @Column({ nullable: true })
  imageUrl?: string;

  @Column({ type: "float", nullable: true })
  discountRate?: number;

  @Column({ type: "float" })
  finalPrice!: number; // In USD

  @Column()
  targetUrl!: string;

  @Column()
  @Index()
  expiresAt!: Date; // UTC

  @Column({ default: true })
  isActive!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
