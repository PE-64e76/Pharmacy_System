import { AnyKeys, CreateOptions, FlattenMaps, HydratedDocument, Model, PopulateOptions, ProjectionType, QueryFilter, QueryOptions } from "mongoose";

export abstract class BaseRepository<TRawDocument> {

    constructor(protected readonly model: Model<TRawDocument>) { }

    async create(
        {
            data,
            options
        }: { data: AnyKeys<TRawDocument>[], options?: CreateOptions; }): Promise<HydratedDocument<TRawDocument>[]> {
        return await this.model.create(data as any, options);
    }

    async createOne({
        data,
        options = {}
    }: {
        data: AnyKeys<TRawDocument>,
        options?: CreateOptions | undefined;
    }): Promise<HydratedDocument<TRawDocument>> {
        const [user] = await this.create({ data: [data], options: options }) || [];
        return user as HydratedDocument<TRawDocument>;
    }

    async findOne({
        filter,
        projection,
        options
    }: {
        filter: QueryFilter<TRawDocument>,
        projection?: ProjectionType<TRawDocument> | null | undefined,
        options?: QueryOptions<TRawDocument> & { lean: false; };
    }): Promise<HydratedDocument<TRawDocument> | null>;


    async findOne({
        filter,
        projection,
        options
    }: {
        filter: QueryFilter<TRawDocument>,
        projection?: ProjectionType<TRawDocument> | null | undefined,
        options?: QueryOptions<TRawDocument> & { lean: true; };
    }): Promise<FlattenMaps<TRawDocument> | null>;


    async findOne({
        filter = {},
        projection,
        options
    }: {
        filter: QueryFilter<TRawDocument>,
        projection?: ProjectionType<TRawDocument> | null | undefined,
        options?: QueryOptions<TRawDocument>;
    }): Promise<FlattenMaps<TRawDocument> | HydratedDocument<TRawDocument> | null | any> {
        const query = this.model.findOne(filter, projection);
        if (options?.populate) { query.populate(options.populate as PopulateOptions[]); }
        if (options?.lean !== undefined) { query.lean(options.lean); }
        return await query.exec();
    }

    async findById({
        id,
        projection,
        options
    }: {
        id: string,
        projection?: ProjectionType<TRawDocument> | null | undefined,
        options?: QueryOptions<TRawDocument>;
    }): Promise<HydratedDocument<TRawDocument> | FlattenMaps<TRawDocument> | null | any> {
        const query = this.model.findById(id, projection);
        if (options?.populate) { query.populate(options.populate as PopulateOptions[]); }
        if (options?.lean !== undefined) { query.lean(options.lean); }
        return await query.exec();
    }

    async find({
        filter = {},
        projection,
        options
    }: {
        filter: QueryFilter<TRawDocument>,
        projection?: ProjectionType<TRawDocument> | null | undefined,
        options?: QueryOptions<TRawDocument> & { page?: number, limit?: number; };
    }): Promise<HydratedDocument<TRawDocument>[] | FlattenMaps<TRawDocument>[] | any[]> {
        const query = this.model.find(filter, projection);
        if (options?.populate) { query.populate(options.populate as PopulateOptions[]); }
        if (options?.sort) { query.sort(options.sort); }
        if (options?.limit) { query.limit(options.limit); }
        if (options?.page && options?.limit) { query.skip((options.page - 1) * options.limit); }
        if (options?.lean !== undefined) { query.lean(options.lean); }
        return await query.exec();
    }

    async count({ filter = {} }: { filter: QueryFilter<TRawDocument>; }): Promise<number> {
        return await this.model.countDocuments(filter);
    }

    async updateOne({
        filter,
        data,
        options
    }: {
        filter: QueryFilter<TRawDocument>,
        data: Record<string, unknown>,
        options?: QueryOptions<TRawDocument>;
    }) {
        return await this.model.updateOne(filter, data, options as any);
    }

    async findByIdAndUpdate({
        id,
        data,
        options = { new: true }
    }: {
        id: string,
        data: Record<string, unknown>,
        options?: QueryOptions<TRawDocument>;
    }): Promise<HydratedDocument<TRawDocument> | null> {
        return await this.model.findByIdAndUpdate(id, data, options as any) as HydratedDocument<TRawDocument> | null;
    }

    async deleteOne({ filter }: { filter: QueryFilter<TRawDocument>; }) {
        return await this.model.deleteOne(filter);
    }

    async findByIdAndDelete({
        id
    }: {
        id: string;
    }): Promise<HydratedDocument<TRawDocument> | null> {
        return await this.model.findByIdAndDelete(id) as HydratedDocument<TRawDocument> | null;
    }
}