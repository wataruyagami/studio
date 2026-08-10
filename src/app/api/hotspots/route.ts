import { NextResponse } from 'next/server';
import { firestore } from '../../../firebase/server';

export const revalidate = 0; // Disable cache

export async function GET(request: Request) {
    try {
        const snapshot = await firestore.collection('validated_hotspots').get();
        
        const hotspots = snapshot.docs.map(doc => {
            const data = doc.data();
            // Convert timestamps to string to safely pass to frontend
            if (data.createdAt && typeof data.createdAt.toDate === 'function') {
                data.createdAt = data.createdAt.toDate().toISOString();
            }
            if (data.expiresAt && typeof data.expiresAt.toDate === 'function') {
                data.expiresAt = data.expiresAt.toDate().toISOString();
            }
            return data;
        });

        const responsePayload = JSON.stringify({ hotspots });
        const etag = `W/"${Buffer.from(responsePayload).length}_${hotspots.length}"`;

        const clientEtag = request.headers.get('if-none-match');
        if (clientEtag === etag) {
            return new NextResponse(null, {
                status: 304,
                headers: {
                    'ETag': etag,
                    'Cache-Control': 'public, max-age=180, s-maxage=300, stale-while-revalidate=600',
                },
            });
        }

        return new NextResponse(responsePayload, {
            status: 200,
            headers: {
                'Content-Type': 'application/json',
                'ETag': etag,
                'Cache-Control': 'public, max-age=180, s-maxage=300, stale-while-revalidate=600',
            },
        });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
